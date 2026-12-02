// Fills a NEW, EMPTY database with TedBus' routes and buses (from routedata.json and busdata.json).
//
// Run it once from the  frontend/server  folder:
//     node seed.js            -> writes the data into the database in your .env (MONGO_URI)
//     node seed.js --dry      -> only checks the files, writes nothing
//
// Why is this needed? A new MongoDB cluster starts empty, so bus search would find nothing.
// The buses point to their route by an id; this script gives each route the id its buses expect.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// The two .json files hold several JSON objects one after another (MongoDB export style)
function readObjects(file) {
  const text = fs.readFileSync(file, 'utf8');
  const out = [];
  let depth = 0, start = -1, inString = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') { if (depth === 0) start = i; depth++; }
    else if (ch === '}') { depth--; if (depth === 0) out.push(JSON.parse(text.slice(start, i + 1))); }
  }
  return out;
}

// {"$numberInt":"5"} -> 5, {"$numberDouble":"3.9"} -> 3.9
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    if ('$numberInt' in value) return Number(value.$numberInt);
    if ('$numberDouble' in value) return Number(value.$numberDouble);
    const copy = {};
    for (const k of Object.keys(value)) copy[k] = clean(value[k]);
    return copy;
  }
  return value;
}

function build() {
  const routes = readObjects(path.join(__dirname, '..', 'routedata.json')).map(clean);
  const buses = readObjects(path.join(__dirname, '..', 'busdata.json')).map(clean);

  // The buses use 5 different route ids. They were created in the same order as the routes in
  // routedata.json, so sorting the ids gives the matching order.
  const ids = [...new Set(buses.map((b) => b.routes))].sort();
  if (ids.length !== routes.length) {
    throw new Error(`Expected ${routes.length} route ids in busdata.json but found ${ids.length}`);
  }
  routes.forEach((r, i) => (r._id = new mongoose.Types.ObjectId(ids[i])));
  buses.forEach((b) => {
    b.routes = new mongoose.Types.ObjectId(b.routes);
    if (!b.images) b.images = 'https://example.com/bus-image.jpg';
  });
  return { routes, buses };
}

async function main() {
  const { routes, buses } = build();
  console.log(`Found ${routes.length} routes and ${buses.length} buses.`);
  routes.forEach((r) => console.log(`  ${r.departureLocation.name} -> ${r.arrivalLocation.name}  (${r._id})`));
  if (process.argv.includes('--dry')) return console.log('Dry run: nothing was written.');

  const url = process.env.MONGO_URI;
  if (!url) throw new Error('MONGO_URI is missing. Add it to frontend/server/.env first.');
  await mongoose.connect(url);

  const Route = require('./models/route');
  const Bus = require('./models/bus');
  if ((await Route.countDocuments()) > 0 || (await Bus.countDocuments()) > 0) {
    console.log('This database already has routes or buses, so nothing was added.');
  } else {
    await Route.insertMany(routes);
    await Bus.insertMany(buses);
    console.log('Done! Routes and buses were added.');
  }
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
}
module.exports = { build };
