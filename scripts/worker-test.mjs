import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import worker, { mapAdRow, validateAdInput } from '../worker.js';

const require = createRequire(import.meta.url);
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');

const input = validateAdInput({
  title: '  Test bicycle  ',
  description: '  Great condition  ',
  price: '125',
  city: 'Paris',
  cat: 'Home',
  condition: 'like',
  seller: 'private',
  sellerName: 'Test seller',
  img: 'https://example.com/bike.jpg',
});
assert.equal(input.titleFr, 'Test bicycle');
assert.equal(input.price, 125);
assert.equal(input.sellerName, 'Test seller');
assert.throws(() => validateAdInput({ ...input, cat: 'Invalid' }), /Invalid category/);
assert.throws(() => validateAdInput({ ...input, price: -1 }), /valid price/);
assert.throws(() => validateAdInput({ ...input, city: 'London' }), /supported French city/);
assert.throws(() => validateAdInput({ ...input, img: 'javascript:alert(1)' }), /HTTP or HTTPS/);

const mapped = mapAdRow({
  id: 7,
  title_fr: 'Vélo',
  title_en: 'Bike',
  description_fr: 'Description',
  description_en: 'Description',
  price: 125,
  per: 0,
  category: 'Home',
  city: 'Paris',
  image_url: '',
  tag: 'new',
  condition: 'like',
  verified: 1,
  seller_type: 'private',
  seller_name: null,
  created_at: Date.now() - 120000,
});
assert.equal(mapped.id, 'remote-7');
assert.equal(mapped.remoteId, 7);
assert.equal(mapped.verified, true);
assert.ok(mapped.minutes >= 1);

const health = await worker.fetch(new Request('https://example.com/api/health'), { DB: {} });
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { ok: true, database: true });

const asset = await worker.fetch(new Request('https://example.com/'), {
  ASSETS: { fetch: async () => new Response('static asset') },
});
assert.equal(await asset.text(), 'static asset');
console.log('Worker validation, mapping, health and asset checks passed');

const mf = new Miniflare(convertV4MiniflareOptions({
  scriptPath: 'worker.js',
  modules: true,
  compatibilityDate: '2024-11-01',
  d1Databases: { DB: 'davipromo-test' },
  telemetry: { enabled: false },
}));

try {
  const db = await mf.getD1Database('DB');
  const migration = await readFile(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');
  for (const statement of migration.split(';').map((value) => value.trim()).filter(Boolean)) {
    await db.prepare(statement).run();
  }

  const call = async (path, init = {}) => {
    const response = await mf.dispatchFetch(`https://example.com${path}`, init);
    return { response, body: await response.json() };
  };
  const jsonHeaders = { 'content-type': 'application/json' };

  const anonymousCreate = await call('/api/ads', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ title: 'Not allowed', price: 50, city: 'Lyon', cat: 'Home' }),
  });
  assert.equal(anonymousCreate.response.status, 401);

  const magicToken = 'integration-magic-token';
  const tokenHash = createHash('sha256').update(magicToken).digest('hex');
  await db.prepare('INSERT INTO users (email, created_at) VALUES (?, ?)').bind('owner@example.com', Date.now()).run();
  await db
    .prepare('INSERT INTO auth_tokens (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, 'owner@example.com', Date.now() + 60000, Date.now())
    .run();

  const verified = await call('/api/auth/verify', {
    method: 'POST', headers: jsonHeaders, body: JSON.stringify({ token: magicToken }),
  });
  assert.equal(verified.response.status, 200);
  assert.equal(verified.body.user.email, 'owner@example.com');
  const sessionToken = verified.body.token;
  assert.ok(sessionToken);
  const replayed = await call('/api/auth/verify', {
    method: 'POST', headers: jsonHeaders, body: JSON.stringify({ token: magicToken }),
  });
  assert.equal(replayed.response.status, 400);
  const authHeaders = { ...jsonHeaders, authorization: `Bearer ${sessionToken}` };

  const me = await call('/api/auth/me', { headers: authHeaders });
  assert.equal(me.response.status, 200);
  assert.equal(me.body.user.email, 'owner@example.com');

  const created = await call('/api/ads', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ title: 'Owner ad', price: 50, city: 'Lyon', cat: 'Home' }),
  });
  assert.equal(created.response.status, 201);
  const adId = created.body.ad.remoteId;
  assert.ok(adId);

  const updated = await call(`/api/ads/remote-${adId}`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ title: 'Updated owner ad', price: 60, city: 'Lyon', cat: 'Home' }),
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.ad.title.fr, 'Updated owner ad');

  const anonymousUpdate = await call(`/api/ads/remote-${adId}`, {
    method: 'PATCH',
    headers: jsonHeaders,
    body: JSON.stringify({ title: 'Not allowed', price: 60, city: 'Lyon', cat: 'Home' }),
  });
  assert.equal(anonymousUpdate.response.status, 401);

  const message = await call(`/api/ads/remote-${adId}/contact`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ name: 'Buyer', email: 'buyer@example.com', message: 'Is this available?' }),
  });
  assert.equal(message.response.status, 201);
  assert.equal(message.body.stored, true);
  assert.equal(message.body.emailSent, false);
  const storedMessage = await db.prepare('SELECT message FROM messages WHERE ad_id = ?').bind(adId).first();
  assert.equal(storedMessage.message, 'Is this available?');

  const unavailableEmail = await call('/api/auth/request', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ email: 'nobody@example.com' }),
  });
  assert.equal(unavailableEmail.response.status, 503);

  const loggedOut = await call('/api/auth/logout', { method: 'POST', headers: authHeaders });
  assert.equal(loggedOut.response.status, 200);
  const afterLogout = await call('/api/auth/me', { headers: authHeaders });
  assert.equal(afterLogout.response.status, 401);

  console.log('Worker D1 ads, magic-link sessions, authorization and contact checks passed');
} finally {
  await mf.dispose();
}
