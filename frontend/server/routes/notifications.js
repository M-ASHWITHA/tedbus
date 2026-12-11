const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Notification = require('../models/notification');
const Customer = require('../models/customer');
const Booking = require('../models/booking');
const Bus = require('../models/bus');
const { auth, admin } = require('../middleware/community');
const { JWT_SECRET } = require('../config');
const { LANGUAGES } = require('../services/notificationTemplates');
const { notify, retryFailed, toClient } = require('../services/notificationService');
const jobs = require('../services/jobs');
const hub = require('../services/sseHub');

const PAGE_SIZE = 15;

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((e) => {
    if (e.name === 'ValidationError' || e.name === 'CastError') return res.status(400).json({ message: e.message });
    console.error(e);
    res.status(500).json({ message: 'Server error. Please try again.' });
  });

/* ---------- real-time stream (Server-Sent Events) ---------- */
// The browser cannot send a header with EventSource, so the token travels in the address.
router.get('/stream', (req, res) => {
  let userId;
  try {
    userId = String(jwt.verify(String(req.query.token || ''), JWT_SECRET).id);
  } catch (e) {
    return res.status(401).end();
  }
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('event: ready\ndata: {}\n\n');
  hub.add(userId, res);
  req.on('close', () => hub.remove(userId, res));
});

/* ---------- history ---------- */

router.get('/', auth, wrap(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const filter = { user: req.user._id };
  if (req.query.type) filter.type = req.query.type;
  if (req.query.unread === 'true') filter.read = false;
  const items = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE + 1);
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json({ items: items.slice(0, PAGE_SIZE).map(toClient), hasMore: items.length > PAGE_SIZE, unread });
}));

router.get('/unread-count', auth, wrap(async (req, res) => {
  res.json({ unread: await Notification.countDocuments({ user: req.user._id, read: false }) });
}));

router.post('/read-all', auth, wrap(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
}));

router.patch('/:id/read', auth, wrap(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.json({ ok: true });
}));

/* ---------- preferences ---------- */

router.get('/preferences', auth, wrap(async (req, res) => {
  const p = req.user.notificationPreferences || {};
  res.json({
    email: p.email !== false,
    push: p.push !== false,
    promotional: p.promotional !== false,
    language: req.user.language || 'en',
    theme: req.user.theme || null,
    languages: LANGUAGES,
    pushDevices: (req.user.pushSubscriptions || []).length,
  });
}));

router.put('/preferences', auth, wrap(async (req, res) => {
  const { email, push, promotional, language, theme } = req.body;
  if (typeof email === 'boolean') req.user.notificationPreferences.email = email;
  if (typeof push === 'boolean') req.user.notificationPreferences.push = push;
  if (typeof promotional === 'boolean') req.user.notificationPreferences.promotional = promotional;
  if (language !== undefined) {
    if (!LANGUAGES.some((l) => l.code === language)) return res.status(400).json({ message: 'Unsupported language' });
    req.user.language = language;
  }
  if (theme !== undefined) {
    if (theme !== 'light' && theme !== 'dark') return res.status(400).json({ message: 'Unsupported theme' });
    req.user.theme = theme;
  }
  await req.user.save();
  res.json({ ok: true });
}));

/* ---------- push devices ---------- */

router.get('/push/public-key', (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY || null });
});

router.post('/push/subscribe', auth, wrap(async (req, res) => {
  const sub = req.body.subscription;
  if (!sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    return res.status(400).json({ message: 'Invalid push subscription' });
  }
  await Customer.updateOne({ _id: req.user._id }, { $pull: { pushSubscriptions: { endpoint: sub.endpoint } } });
  await Customer.updateOne(
    { _id: req.user._id },
    { $push: { pushSubscriptions: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } } } }
  );
  res.json({ ok: true });
}));

router.post('/push/unsubscribe', auth, wrap(async (req, res) => {
  await Customer.updateOne({ _id: req.user._id }, { $pull: { pushSubscriptions: { endpoint: req.body.endpoint } } });
  res.json({ ok: true });
}));

/* ---------- try it yourself ---------- */

router.post('/test', auth, wrap(async (req, res) => {
  const n = await notify(req.user, 'journey_reminder', {
    from: 'Delhi', to: 'Jaipur', date: new Date().toISOString().slice(0, 10), time: 11, seats: [1, 2], test: true,
  });
  res.json({ ok: true, id: n && n._id });
}));

/* ---------- admin ---------- */

router.get('/admin/buses', auth, admin, wrap(async (req, res) => {
  const buses = await Bus.find().populate('routes');
  res.json(buses.map((b) => ({
    _id: b._id,
    operator: b.operatorName,
    time: b.departureTime,
    from: b.routes && b.routes.departureLocation ? b.routes.departureLocation.name : '',
    to: b.routes && b.routes.arrivalLocation ? b.routes.arrivalLocation.name : '',
  })));
}));

// Change a bus's departure hour and tell everyone who has booked it
router.post('/admin/schedule-change', auth, admin, wrap(async (req, res) => {
  const { busId, newTime, reason } = req.body;
  const hour = parseInt(newTime, 10);
  if (!busId || Number.isNaN(hour) || hour < 0 || hour > 23) {
    return res.status(400).json({ message: 'Choose a bus and a new departure hour between 0 and 23.' });
  }
  const bus = await Bus.findById(busId);
  if (!bus) return res.status(404).json({ message: 'Bus not found' });

  bus.departureTime = String(hour).padStart(2, '0');
  await bus.save();

  const bookings = await Booking.find({ busId: String(bus._id), status: 'upcoming' });
  let notified = 0;
  for (const b of bookings) {
    const oldTime = b.departureDetails.time;
    const shift = hour - Number(oldTime);
    b.departureDetails.time = hour;
    const arrival = Number(b.arrivalDetails.time);
    if (!Number.isNaN(arrival)) b.arrivalDetails.time = String((arrival + shift + 24) % 24);
    b.reminderSent = false;            // the reminder should use the new time
    await b.save();
    const n = await notify(b.customerId, 'schedule_change', {
      from: b.departureDetails.city, to: b.arrivalDetails.city, date: b.departureDetails.date,
      oldTime, newTime: hour, reason: String(reason || '').trim(), bookingId: String(b._id),
    }).catch((e) => { console.error('schedule notify failed:', e.message); return null; });
    if (n) notified++;
  }
  res.json({ bookings: bookings.length, notified });
}));

// Send an offer to everybody who allows promotional messages
router.post('/admin/promotion', auth, admin, wrap(async (req, res) => {
  const offer = String(req.body.offer || '').trim();
  if (offer.length < 5) return res.status(400).json({ message: 'Please write the offer text (at least 5 characters).' });
  const users = await Customer.find({ 'notificationPreferences.promotional': { $ne: false } });
  let sent = 0;
  for (const u of users) {
    const n = await notify(u, 'promotional', { offer }).catch((e) => { console.error(e.message); return null; });
    if (n) sent++;
  }
  res.json({ sent, optedOut: await Customer.countDocuments({ 'notificationPreferences.promotional': false }) });
}));

// Delivery tracking overview: how many sent / retrying / failed / skipped per channel
router.get('/admin/stats', auth, admin, wrap(async (req, res) => {
  const rows = await Notification.aggregate([
    { $unwind: '$channels' },
    { $group: { _id: { channel: '$channels.channel', status: '$channels.status' }, count: { $sum: 1 } } },
  ]);
  const stats = {};
  for (const r of rows) {
    stats[r._id.channel] = stats[r._id.channel] || {};
    stats[r._id.channel][r._id.status] = r.count;
  }
  res.json(stats);
}));

router.post('/admin/retry-failed', auth, admin, wrap(async (req, res) => {
  res.json(await retryFailed());
}));

router.post('/admin/run-jobs', auth, admin, wrap(async (req, res) => {
  res.json(await jobs.runAll());
}));

// Optional: an outside timer (e.g. cron-job.org) can call this every few minutes.
// It also keeps a sleeping free server awake. Needs CRON_KEY in the server settings.
router.get('/cron/run', wrap(async (req, res) => {
  if (!process.env.CRON_KEY || req.query.key !== process.env.CRON_KEY) return res.status(404).end();
  res.json(await jobs.runAll());
}));

module.exports = router;
