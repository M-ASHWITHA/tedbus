// Route planning: turns a list of places into suggested routes with traffic information.
//
// Two providers, chosen automatically:
//  1) TomTom (set TOMTOM_API_KEY): real live traffic - delays, congestion and incidents.
//  2) Free fallback (no key): OpenStreetMap data through the public OSRM server. It has no live traffic,
//     so the delay is an ESTIMATE from the time of day (rush hours) and the type of road.
//     The answer says which one was used in "trafficSource" ("live" or "estimated"), so the screen can tell the user.
const CACHE_MS = 60 * 1000;
const cache = new Map();

async function getJson(url, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { headers, signal: ctrl.signal });
    if (!res.ok) {
      let detail = '';
      try { detail = (await res.text()).slice(0, 300); } catch (e) { /* ignore */ }
      const err = new Error('Map service answered ' + res.status + (detail ? ': ' + detail : ''));
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- place search (OpenStreetMap Nominatim) ---------- */
async function geocode(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const key = 'g:' + q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.data;
  const data = await getJson(
    'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=0&q=' + encodeURIComponent(q),
    { 'User-Agent': 'TedBus-Student-Project/1.0 (route planner)', 'Accept-Language': 'en' }
  );
  const list = (Array.isArray(data) ? data : []).map((p) => ({
    name: String(p.display_name || '').split(',').slice(0, 3).join(',').trim() || q,
    fullName: p.display_name,
    lat: Number(p.lat),
    lng: Number(p.lon),
  }));
  cache.set(key, { t: Date.now(), data: list });
  return list;
}

/* ---------- helpers ---------- */
function congestionFromRatio(delay, base) {
  if (!base) return 'low';
  const r = delay / base;
  if (r < 0.1) return 'low';
  if (r < 0.3) return 'moderate';
  return 'heavy';
}

// Rush hour factor in Indian time: 1 = free flowing, higher = busier
function rushFactor(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false, weekday: 'short',
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour').value) % 24;
  const day = parts.find((p) => p.type === 'weekday').value;
  const weekend = day === 'Sat' || day === 'Sun';
  let f = 1;
  if (hour >= 8 && hour < 11) f = 1.5;
  else if (hour >= 17 && hour < 21) f = 1.6;
  else if (hour >= 11 && hour < 17) f = 1.2;
  else if (hour >= 21 && hour < 23) f = 1.1;
  if (weekend) f = 1 + (f - 1) * 0.6;
  return f;
}

function sampleLine(points, max = 600) {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out = [];
  for (let i = 0; i < max; i++) out.push(points[Math.floor(i * step)]);
  out.push(points[points.length - 1]);
  return out;
}

/* ---------- free provider: OSRM + estimated traffic ---------- */
async function planWithOsrm(points, departAt) {
  const coords = points.map((p) => p.lng + ',' + p.lat).join(';');
  const url = 'https://router.project-osrm.org/route/v1/driving/' + coords +
    '?alternatives=3&overview=full&geometries=geojson&steps=false';
  const data = await getJson(url);
  if (data.code !== 'Ok' || !data.routes || !data.routes.length) {
    const err = new Error('No road route found between these places.');
    err.status = 404;
    throw err;
  }
  const factor = rushFactor(departAt || new Date());
  const routes = data.routes.map((r, i) => {
    const distanceKm = r.distance / 1000;
    const baseMin = r.duration / 60;
    const avgSpeed = baseMin > 0 ? distanceKm / (baseMin / 60) : 50;
    // slow, city-like routes suffer more in rush hour than fast highway routes
    const urban = Math.min(1.2, Math.max(0.3, (70 - avgSpeed) / 40));
    const trafficMin = baseMin * (1 + (factor - 1) * urban);
    const delayMin = trafficMin - baseMin;
    const line = r.geometry.coordinates.map((c) => [c[1], c[0]]);
    const level = congestionFromRatio(delayMin, baseMin);
    return {
      id: 'r' + (i + 1),
      distanceKm: round1(distanceKm),
      baseMinutes: Math.round(baseMin),
      trafficMinutes: Math.round(trafficMin),
      delayMinutes: Math.max(0, Math.round(delayMin)),
      congestion: level,
      geometry: sampleLine(line),
      segments: [{ from: 0, to: Math.max(0, Math.min(line.length, 600) - 1), level }],
      incidents: [],
    };
  });
  return { provider: 'osrm', trafficSource: 'estimated', routes };
}

/* ---------- live provider: TomTom ---------- */
async function planWithTomTom(points, departAt) {
  const key = process.env.TOMTOM_API_KEY;
  const locs = points.map((p) => p.lat + ',' + p.lng).join(':');
  let url = 'https://api.tomtom.com/routing/1/calculateRoute/' + locs + '/json?key=' + encodeURIComponent(key) +
    '&traffic=true&travelMode=car&routeType=fastest&computeTravelTimeFor=all&sectionType=traffic';
  if (points.length === 2) url += '&maxAlternatives=2'; // TomTom gives alternatives only without waypoints
  if (departAt && departAt.getTime() > Date.now() + 60000) url += '&departAt=' + encodeURIComponent(departAt.toISOString().replace(/\.\d+Z$/, 'Z'));
  const data = await getJson(url);
  if (!data.routes || !data.routes.length) {
    const err = new Error('No road route found between these places.');
    err.status = 404;
    throw err;
  }
  const routes = data.routes.map((r, i) => {
    const s = r.summary;
    const all = [];
    (r.legs || []).forEach((leg) => (leg.points || []).forEach((p) => all.push([p.latitude, p.longitude])));
    const baseSec = s.noTrafficTravelTimeInSeconds || s.travelTimeInSeconds - (s.trafficDelayInSeconds || 0);
    const delaySec = s.trafficDelayInSeconds || 0;
    const step = all.length > 600 ? all.length / 600 : 1; // we thin the line; section indexes are scaled the same way
    const line = step === 1 ? all : sampleLine(all);
    const scale = (idx) => Math.min(line.length - 1, Math.floor(idx / step));
    const segments = [];
    const incidents = [];
    let cursor = 0;
    (r.sections || []).filter((x) => x.sectionType === 'TRAFFIC').forEach((x) => {
      const from = scale(x.startPointIndex);
      const to = scale(x.endPointIndex);
      const mag = x.magnitudeOfDelay || 0;
      const level = mag >= 3 ? 'heavy' : mag >= 1 ? 'moderate' : 'low';
      if (from > cursor) segments.push({ from: cursor, to: from, level: 'low' });
      segments.push({ from, to: Math.max(from, to), level });
      cursor = Math.max(cursor, to);
      if (level !== 'low' || (x.delayInSeconds || 0) > 60) {
        incidents.push({
          type: String(x.simpleCategory || 'JAM').toLowerCase(),
          delayMinutes: Math.round((x.delayInSeconds || 0) / 60),
          lat: all[Math.min(all.length - 1, x.startPointIndex)] ? all[Math.min(all.length - 1, x.startPointIndex)][0] : null,
          lng: all[Math.min(all.length - 1, x.startPointIndex)] ? all[Math.min(all.length - 1, x.startPointIndex)][1] : null,
        });
      }
    });
    if (cursor < line.length - 1) segments.push({ from: cursor, to: line.length - 1, level: 'low' });
    if (!segments.length) segments.push({ from: 0, to: line.length - 1, level: 'low' });
    return {
      id: 'r' + (i + 1),
      distanceKm: round1(s.lengthInMeters / 1000),
      baseMinutes: Math.round(baseSec / 60),
      trafficMinutes: Math.round(s.travelTimeInSeconds / 60),
      delayMinutes: Math.max(0, Math.round(delaySec / 60)),
      congestion: congestionFromRatio(delaySec, baseSec),
      geometry: line,
      segments,
      incidents: incidents.sort((a, b) => b.delayMinutes - a.delayMinutes).slice(0, 5),
    };
  });
  return { provider: 'tomtom', trafficSource: 'live', routes };
}

function round1(n) { return Math.round(n * 10) / 10; }

/* ---------- public function ---------- */
async function plan(points, departAt) {
  const key = 'p:' + points.map((p) => p.lat.toFixed(4) + ',' + p.lng.toFixed(4)).join('|') + '|' +
    (departAt ? Math.floor(departAt.getTime() / 60000) : 'now');
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return { ...hit.data, cached: true };

  let result;
  if (process.env.TOMTOM_API_KEY) {
    try {
      result = await planWithTomTom(points, departAt);
    } catch (e) {
      if (e.status === 404) throw e;
      console.error('TomTom failed, using the free provider:', e.message);
      result = await planWithOsrm(points, departAt);
    }
  } else {
    result = await planWithOsrm(points, departAt);
  }
  result.updatedAt = new Date().toISOString();
  cache.set(key, { t: Date.now(), data: result });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return result;
}

module.exports = { geocode, plan, congestionFromRatio, rushFactor };
