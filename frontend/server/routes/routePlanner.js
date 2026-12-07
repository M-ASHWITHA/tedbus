const router = require('express').Router();
const SavedRoute = require('../models/savedRoute');
const { auth } = require('../middleware/community');
const routing = require('../services/routing');

const MAX_POINTS = 8;
const MAX_SAVED = 20;

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((e) => {
    if (e.name === 'ValidationError' || e.name === 'CastError') return res.status(400).json({ message: e.message });
    if (e.name === 'AbortError') return res.status(504).json({ message: 'The map service is slow right now. Please try again.' });
    if (e.status === 404) return res.status(404).json({ message: e.message });
    console.error('route planner:', e.message);
    res.status(502).json({ message: 'The map service could not be reached. Please try again in a moment.' });
  });

// a tiny limiter so nobody can hammer the free map services through us (60 requests a minute per address)
const hits = new Map();
router.use((req, res, next) => {
  const ip = req.ip || 'x';
  const now = Date.now();
  const row = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (row.length >= 60) return res.status(429).json({ message: 'Too many requests. Please wait a minute.' });
  row.push(now);
  hits.set(ip, row);
  if (hits.size > 2000) hits.clear();
  next();
});

function cleanPoints(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const p of raw) {
    const lat = Number(p && p.lat);
    const lng = Number(p && p.lng);
    if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    out.push({ name: String((p && p.name) || '').slice(0, 200) || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng });
  }
  return out;
}

// what the server can do right now (the screen uses it to say "live traffic" or "estimated traffic")
router.get('/info', (req, res) => {
  res.json({ liveTraffic: !!process.env.TOMTOM_API_KEY, maxPoints: MAX_POINTS });
});

// search places by name
router.get('/geocode', wrap(async (req, res) => {
  res.json(await routing.geocode(req.query.q));
}));

// plan: [{lat,lng,name}, ...] first = start, last = destination, the middle ones are stops
router.post('/plan', wrap(async (req, res) => {
  const points = cleanPoints(req.body && req.body.points);
  if (!points || points.length < 2) return res.status(400).json({ message: 'Choose a start and a destination.' });
  if (points.length > MAX_POINTS) return res.status(400).json({ message: `You can use up to ${MAX_POINTS} places.` });
  let departAt = null;
  if (req.body.departAt) {
    const d = new Date(req.body.departAt);
    if (!isNaN(d.getTime())) departAt = d;
  }
  res.json(await routing.plan(points, departAt));
}));

/* ---------- saved routes (signed in) ---------- */
router.get('/saved', auth, wrap(async (req, res) => {
  res.json(await SavedRoute.find({ user: req.user._id }).sort({ createdAt: -1 }).lean());
}));

router.post('/saved', auth, wrap(async (req, res) => {
  const points = cleanPoints(req.body && req.body.points);
  const name = String((req.body && req.body.name) || '').trim();
  if (!name) return res.status(400).json({ message: 'Please give the route a name.' });
  if (!points || points.length < 2 || points.length > MAX_POINTS) return res.status(400).json({ message: 'A saved route needs a start and a destination.' });
  if ((await SavedRoute.countDocuments({ user: req.user._id })) >= MAX_SAVED) {
    return res.status(400).json({ message: `You can save up to ${MAX_SAVED} routes. Delete one first.` });
  }
  res.status(201).json(await SavedRoute.create({ user: req.user._id, name, points }));
}));

router.delete('/saved/:id', auth, wrap(async (req, res) => {
  const row = await SavedRoute.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!row) return res.status(404).json({ message: 'Route not found.' });
  res.json({ ok: true });
}));

module.exports = router;
