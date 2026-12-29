/* ============================================================
   Listingly — static host + JSON API
   Dependency-free (Node built-ins only).

     node server.js            # serves the site + API on :8080
     PORT=3000 node server.js

   Data lives in data/db.json (seeded from data.js on first run).
   ============================================================ */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const FAV_FILE = path.join(DATA_DIR, 'favourites.json');
const MSG_FILE = path.join(DATA_DIR, 'messages.json');

const seed = require('./data.js');

/* ---------- storage ---------- */
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { return fallback; }
}
function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}

function seedDB() {
  const existing = readJSON(DB_FILE, null);
  if (existing && Array.isArray(existing.listings) && existing.listings.length) return existing;
  const db = { listings: seed.LISTINGS, nextId: seed.LISTINGS.length + 1 };
  writeJSON(DB_FILE, db);
  return db;
}

let db = seedDB();
const favourites = () => readJSON(FAV_FILE, {});
const messages = () => readJSON(MSG_FILE, []);

/* ---------- helpers ---------- */
function send(res, status, body, headers) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, Object.assign({
    'Content-Type': typeof body === 'string' || Buffer.isBuffer(body)
      ? (headers && headers['Content-Type']) || 'text/plain; charset=utf-8'
      : 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Cache-Control': 'no-store'
  }, headers || {}));
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) { reject(new Error('payload too large')); req.destroy(); return; }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function matches(item, q) {
  const hay = (item.title + ' ' + (item.description || '') + ' ' + (item.location || '') +
    ' ' + (item.area || '')).toLowerCase();
  return hay.includes(q.toLowerCase());
}

function sortList(list, sort) {
  const by = {
    new: (a, b) => new Date(b.posted) - new Date(a.posted),
    featured: (a, b) => (b.featured - a.featured) || (new Date(b.posted) - new Date(a.posted)),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price
  };
  return list.slice().sort(by[sort] || by.new);
}

/* ---------- API ---------- */
async function handleApi(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const route = parts.slice(1).join('/');

  if (req.method === 'OPTIONS') return send(res, 204, '');

  if (route === 'health') return send(res, 200, { ok: true, listings: db.listings.length });

  if (route === 'meta') {
    return send(res, 200, {
      categories: seed.CATEGORIES,
      countries: seed.COUNTRIES,
      cities: seed.CITIES,
      mapHome: seed.MAP_HOME,
      currency: seed.CURRENCY,
      stats: {
        listings: db.listings.length,
        categories: seed.CATEGORIES.length,
        countries: seed.COUNTRIES.length,
        cities: seed.CITIES.length
      }
    });
  }

  if (route === 'listings' && req.method === 'GET') {
    let list = db.listings.slice();
    if (url.searchParams.get('category')) list = list.filter((i) => i.category === url.searchParams.get('category'));
    if (url.searchParams.get('country')) list = list.filter((i) => i.country === url.searchParams.get('country'));
    if (url.searchParams.get('area')) list = list.filter((i) => i.area === url.searchParams.get('area'));
    if (url.searchParams.get('condition')) list = list.filter((i) => i.condition === url.searchParams.get('condition'));
    if (url.searchParams.get('featured') === 'true') list = list.filter((i) => i.featured);
    if (url.searchParams.get('q')) list = list.filter((i) => matches(i, url.searchParams.get('q')));
    list = sortList(list, url.searchParams.get('sort') || 'new');
    const total = list.length;
    const offset = Number(url.searchParams.get('offset')) || 0;
    const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200);
    return send(res, 200, { listings: list.slice(offset, offset + limit), total });
  }

  if (route.startsWith('listings/') && req.method === 'GET') {
    const id = Number(route.split('/')[1]);
    const item = db.listings.find((i) => i.id === id);
    if (!item) return send(res, 404, { error: 'not found' });
    return send(res, 200, item);
  }

  if (route === 'listings' && req.method === 'POST') {
    const body = await readBody(req);
    const title = String(body.title || '').trim();
    const category = String(body.category || '').trim();
    const price = Number(body.price);
    if (title.length < 8) return send(res, 422, { error: 'title must be at least 8 characters' });
    if (!seed.CATEGORIES.some((c) => c.slug === category)) return send(res, 422, { error: 'unknown category' });
    if (!Number.isFinite(price) || price < 0) return send(res, 422, { error: 'invalid price' });
    const area = String(body.area || 'Paris');
    const coords = seed.cityCoord(area);
    const item = {
      id: db.nextId++,
      title,
      category,
      price,
      unit: body.unit || '',
      country: seed.countryOf(area),
      area,
      location: body.location || area,
      condition: body.condition || '—',
      posted: new Date().toISOString(),
      featured: false,
      image: body.image || null,
      description: String(body.description || '').trim(),
      attrs: body.attrs || {},
      seller: Object.assign({ name: 'New seller', rating: null, reviews: 0, response: 'soon', verified: false }, body.seller),
      lat: body.lat || coords.lat,
      lng: body.lng || coords.lng
    };
    db.listings.unshift(item);
    writeJSON(DB_FILE, db);
    return send(res, 201, item);
  }

  if (route.startsWith('listings/') && req.method === 'DELETE') {
    const id = Number(route.split('/')[1]);
    const before = db.listings.length;
    db.listings = db.listings.filter((i) => i.id !== id);
    if (db.listings.length === before) return send(res, 404, { error: 'not found' });
    writeJSON(DB_FILE, db);
    return send(res, 200, { ok: true });
  }

  if (route === 'favourites' && req.method === 'POST') {
    const body = await readBody(req);
    const deviceId = String(body.deviceId || '');
    if (!deviceId) return send(res, 422, { error: 'deviceId required' });
    const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isFinite) : [];
    const all = favourites();
    all[deviceId] = ids;
    writeJSON(FAV_FILE, all);
    return send(res, 200, { ok: true, ids });
  }

  if (route.startsWith('favourites/') && req.method === 'GET') {
    const deviceId = decodeURIComponent(route.split('/')[1] || '');
    const all = favourites();
    return send(res, 200, { ids: all[deviceId] || [] });
  }

  if (route === 'contact' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.message) return send(res, 422, { error: 'name and message required' });
    const list = messages();
    list.push({
      id: Date.now(),
      listingId: Number(body.listingId) || null,
      name: String(body.name).slice(0, 120),
      email: String(body.email || '').slice(0, 160),
      message: String(body.message).slice(0, 2000),
      at: new Date().toISOString()
    });
    writeJSON(MSG_FILE, list);
    return send(res, 201, { ok: true });
  }

  return send(res, 404, { error: 'unknown endpoint' });
}

/* ---------- static files ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, 'bad path'); }
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) return send(res, 403, 'forbidden');

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, 'not found');
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------- server ---------- */
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((e) => {
      if (!res.headersSent) send(res, 400, { error: e.message || 'bad request' });
    });
    return;
  }
  serveStatic(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`Listingly running at http://localhost:${PORT}`);
  console.log(`  · site   http://localhost:${PORT}/`);
  console.log(`  · api    http://localhost:${PORT}/api/listings`);
  console.log(`  · data   ${path.relative(ROOT, DB_FILE)} (${db.listings.length} listings)`);
});
