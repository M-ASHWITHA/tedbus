// The heart of Task 2: create a notification, send it on every channel the user wants,
// track what happened, and retry what failed.

const mongoose = require('mongoose');
const Notification = require('../models/notification');
const Customer = require('../models/customer');
const { render } = require('./notificationTemplates');
const { sendEmail, sendPush } = require('./channels');
const hub = require('./sseHub');

const MAX_ATTEMPTS = 3;                              // first try + 2 retries
const RETRY_DELAYS_MS = [60 * 1000, 5 * 60 * 1000];  // wait 1 minute, then 5 minutes

// What the browser gets to see
function toClient(n) {
  return {
    _id: n._id,
    type: n.type,
    title: n.title,
    message: n.message,
    language: n.language,
    read: n.read,
    createdAt: n.createdAt,
    data: n.data,
    channels: (n.channels || []).map((c) => ({
      channel: c.channel,
      status: c.status,
      attempts: c.attempts,
      lastError: c.lastError,
      sentAt: c.sentAt,
      nextRetryAt: c.nextRetryAt,
    })),
  };
}

// Try one channel once and record the result on the channel object
async function attempt(n, user, ch) {
  ch.attempts = (ch.attempts || 0) + 1;
  try {
    let result;
    if (ch.channel === 'email') {
      result = await sendEmail({ to: user.email, title: n.title, message: n.message });
    } else if (ch.channel === 'push') {
      result = await sendPush(user, { title: n.title, body: n.message, url: '/notifications' });
    } else {
      result = { ok: true };
    }
    if (result && result.skipped) {
      ch.status = 'skipped';
      ch.lastError = result.reason;
      ch.nextRetryAt = undefined;
    } else {
      ch.status = 'sent';
      ch.sentAt = new Date();
      ch.lastError = undefined;
      ch.nextRetryAt = undefined;
    }
  } catch (e) {
    ch.lastError = String(e.message || e).slice(0, 200);
    if (ch.attempts >= MAX_ATTEMPTS) {
      ch.status = 'failed';             // gave up
      ch.nextRetryAt = undefined;
    } else {
      ch.status = 'retrying';           // will be tried again
      ch.nextRetryAt = new Date(Date.now() + RETRY_DELAYS_MS[ch.attempts - 1]);
    }
  }
}

// Send every channel that is waiting (first attempt) or whose retry time has come
async function deliverDue(n, user) {
  const now = new Date();
  for (const ch of n.channels) {
    const due = ch.status === 'pending' || (ch.status === 'retrying' && ch.nextRetryAt && ch.nextRetryAt <= now);
    if (due) await attempt(n, user, ch);
  }
  await n.save();
}

// notify(userOrUserId, 'booking_confirmation', { from, to, date, time, seats, fare, bookingId })
async function notify(userOrId, type, data = {}) {
  let user = userOrId;
  if (!user || !user._id) {
    if (!mongoose.isValidObjectId(userOrId)) return null;
    user = await Customer.findById(userOrId);
  }
  if (!user) return null;

  const prefs = user.notificationPreferences || {};
  if (type === 'promotional' && prefs.promotional === false) return null; // opted out of offers

  const language = user.language || 'en';
  const text = render(type, language, data);

  const off = 'Turned off in notification preferences';
  const channels = [
    { channel: 'inapp', status: 'sent', attempts: 1, sentAt: new Date() },
    prefs.email === false ? { channel: 'email', status: 'skipped', lastError: off } : { channel: 'email', status: 'pending' },
    prefs.push === false ? { channel: 'push', status: 'skipped', lastError: off } : { channel: 'push', status: 'pending' },
  ];

  const n = await Notification.create({
    user: user._id, type, title: text.title, message: text.message, language, data, channels,
  });

  hub.send(String(user._id), toClient(n));  // real-time, in the open browser tab
  await deliverDue(n, user);                // email + push now
  return n;
}

// Called every 30 seconds: retry what is due
async function processRetries() {
  const due = await Notification.find({
    channels: { $elemMatch: { status: 'retrying', nextRetryAt: { $lte: new Date() } } },
  }).limit(50);
  let count = 0;
  for (const n of due) {
    const user = await Customer.findById(n.user);
    if (!user) continue;
    await deliverDue(n, user);
    count++;
  }
  return count;
}

// Admin button: give up-for-good ("failed") deliveries another round of attempts
async function retryFailed() {
  const result = await Notification.updateMany(
    { 'channels.status': 'failed' },
    { $set: { 'channels.$[c].status': 'retrying', 'channels.$[c].attempts': 0, 'channels.$[c].nextRetryAt': new Date() } },
    { arrayFilters: [{ 'c.status': 'failed' }] }
  );
  const done = await processRetries();
  return { reset: result.modifiedCount, retried: done };
}

module.exports = { notify, processRetries, retryFailed, toClient, MAX_ATTEMPTS };
