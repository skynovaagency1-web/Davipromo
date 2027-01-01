const CATEGORIES = new Set(['Vehicles', 'Property', 'Phones', 'Electronics', 'Fashion', 'Home', 'Jobs']);
const CONDITIONS = new Set(['new', 'like', 'used']);
const SELLER_TYPES = new Set(['private', 'business']);
const CITIES = new Set([
  'Paris',
  'Lyon',
  'Marseille',
  'Lille',
  'Nantes',
  'Bordeaux',
  'Toulouse',
  'Strasbourg',
  'Besançon',
]);
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;
const TOKEN_DURATION = 15 * 60 * 1000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function clean(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function validEmail(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function hashToken(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function validateAdInput(input) {
  const body = input && typeof input === 'object' ? input : {};
  const titleFr = clean(body.titleFr || body.title, 160);
  const titleEn = clean(body.titleEn || body.title, 160);
  const description = clean(body.description, 5000);
  const price = Number(body.price);
  const city = clean(body.city, 100);
  const cat = clean(body.cat || body.category, 40);
  const condition = clean(body.condition, 20) || 'like';
  const seller = clean(body.seller || body.sellerType, 20) || 'private';
  const sellerName = clean(body.sellerName, 120);
  const img = clean(body.img || body.imageUrl, 2000);

  if (!titleFr || !titleEn) throw new HttpError(400, 'A title is required.');
  if (!Number.isFinite(price) || price < 0 || price > 100000000) {
    throw new HttpError(400, 'A valid price is required.');
  }
  if (!city) throw new HttpError(400, 'A city is required.');
  if (!CITIES.has(city)) throw new HttpError(400, 'City must be a supported French city.');
  if (!CATEGORIES.has(cat)) throw new HttpError(400, 'Invalid category.');
  if (!CONDITIONS.has(condition)) throw new HttpError(400, 'Invalid condition.');
  if (!SELLER_TYPES.has(seller)) throw new HttpError(400, 'Invalid seller type.');
  if (img && !/^https?:\/\//i.test(img)) throw new HttpError(400, 'Image URL must use HTTP or HTTPS.');

  return {
    titleFr,
    titleEn,
    description,
    price: Math.round(price),
    city,
    cat,
    condition,
    seller,
    sellerName,
    img,
    per: Boolean(body.per),
  };
}

export function mapAdRow(row, now = Date.now()) {
  return {
    id: `remote-${row.id}`,
    remoteId: row.id,
    title: { fr: row.title_fr, en: row.title_en },
    description: row.description_fr || row.description_en
      ? { fr: row.description_fr || '', en: row.description_en || '' }
      : undefined,
    price: row.price,
    per: Boolean(row.per),
    cat: row.category,
    city: row.city,
    minutes: Math.max(0, Math.floor((now - row.created_at) / 60000)),
    img: row.image_url || '',
    tag: row.tag || 'new',
    condition: row.condition,
    verified: Boolean(row.verified),
    seller: row.seller_type,
    sellerName: row.seller_name || undefined,
  };
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'Invalid JSON body.');
  }
}

function requireDatabase(env) {
  if (!env.DB) throw new HttpError(503, 'The D1 database is not configured.');
  return env.DB;
}

function bearerToken(request) {
  const authorization = request.headers.get('authorization') || '';
  return authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
}

async function getSession(env, request) {
  const token = bearerToken(request);
  if (!token) return null;
  const db = requireDatabase(env);
  const tokenHash = await hashToken(token);
  const session = await db
    .prepare(
      `SELECT u.id AS user_id, u.email
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(tokenHash, Date.now())
    .first();
  return session ? { token, tokenHash, userId: session.user_id, email: session.email } : null;
}

async function createSession(env, email) {
  const db = requireDatabase(env);
  const now = Date.now();
  await db
    .prepare('INSERT INTO users (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING')
    .bind(email, now)
    .run();
  const user = await db.prepare('SELECT id, email FROM users WHERE email = ?').bind(email).first();
  if (!user) throw new HttpError(500, 'Could not create the user session.');

  const token = randomToken();
  const tokenHash = await hashToken(token);
  await db
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, user.id, now + SESSION_DURATION, now)
    .run();
  return { token, user: { email: user.email } };
}

async function sendEmail(env, { to, subject, text, html }) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    throw new HttpError(503, 'Email delivery is not configured.');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [to],
      subject,
      text,
      html,
    }),
  });
  if (!response.ok) throw new HttpError(502, 'The email provider could not deliver the message.');
}

async function getAdRow(env, id) {
  const db = requireDatabase(env);
  const numericId = String(id).replace(/^remote-/, '');
  if (!/^\d+$/.test(numericId)) throw new HttpError(404, 'Ad not found.');
  const row = await db.prepare('SELECT * FROM ads WHERE id = ?').bind(Number(numericId)).first();
  if (!row) throw new HttpError(404, 'Ad not found.');
  return row;
}

async function listAds(env) {
  const db = requireDatabase(env);
  const result = await db.prepare('SELECT * FROM ads ORDER BY created_at DESC').all();
  return (result.results || []).map((row) => mapAdRow(row));
}

async function createAd(env, request) {
  const db = requireDatabase(env);
  const input = validateAdInput(await readJson(request));
  const session = await getSession(env, request);
  if (!session) throw new HttpError(401, 'Authentication is required to publish an ad.');
  const now = Date.now();
  const result = await db
    .prepare(
      `INSERT INTO ads
        (title_fr, title_en, description_fr, description_en, price, per, category, city,
         image_url, tag, condition, verified, seller_type, seller_name, owner_email, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.titleFr,
      input.titleEn,
      input.description,
      input.description,
      input.price,
      input.per ? 1 : 0,
      input.cat,
      input.city,
      input.img,
      'new',
      input.condition,
      0,
      input.seller,
      input.sellerName || null,
      session.email,
      now,
    )
    .run();
  const id = result.meta?.last_row_id;
  if (!id) throw new HttpError(500, 'The ad could not be created.');
  const row = await db.prepare('SELECT * FROM ads WHERE id = ?').bind(id).first();
  return json({ ad: mapAdRow(row) }, 201);
}

async function updateAd(env, request, id) {
  const session = await getSession(env, request);
  if (!session) throw new HttpError(401, 'Authentication is required.');
  const row = await getAdRow(env, id);
  if (row.owner_email !== session.email) throw new HttpError(403, 'You cannot edit this ad.');
  const input = validateAdInput(await readJson(request));
  await requireDatabase(env)
    .prepare(
      `UPDATE ads SET title_fr = ?, title_en = ?, description_fr = ?, description_en = ?,
       price = ?, per = ?, category = ?, city = ?, image_url = ?, condition = ?, seller_type = ?
       WHERE id = ?`,
    )
    .bind(
      input.titleFr,
      input.titleEn,
      input.description,
      input.description,
      input.price,
      input.per ? 1 : 0,
      input.cat,
      input.city,
      input.img,
      input.condition,
      input.seller,
      row.id,
    )
    .run();
  return json({ ad: mapAdRow(await getAdRow(env, id)) });
}

async function deleteAd(env, request, id) {
  const session = await getSession(env, request);
  if (!session) throw new HttpError(401, 'Authentication is required.');
  const row = await getAdRow(env, id);
  if (row.owner_email !== session.email) throw new HttpError(403, 'You cannot delete this ad.');
  await requireDatabase(env).prepare('DELETE FROM ads WHERE id = ?').bind(row.id).run();
  return json({ ok: true });
}

async function createMessage(env, request, adId = null) {
  const db = requireDatabase(env);
  const body = await readJson(request);
  const name = clean(body.name, 120);
  const email = clean(body.email, 254).toLowerCase();
  const subject = clean(body.subject, 180) || 'Davipromo contact';
  const message = clean(body.message, 5000);
  if (!name || !validEmail(email) || !message) {
    throw new HttpError(400, 'Name, a valid email and a message are required.');
  }
  let normalizedAdId = null;
  if (adId !== null || body.adId) {
    const row = await getAdRow(env, adId || body.adId);
    normalizedAdId = row.id;
  }
  const now = Date.now();
  await db
    .prepare(
      'INSERT INTO messages (name, email, subject, message, ad_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(name, email, subject, message, normalizedAdId, now)
    .run();

  let emailSent = false;
  if (env.CONTACT_TO_EMAIL && env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) {
    try {
      await sendEmail(env, {
        to: env.CONTACT_TO_EMAIL,
        subject: `[Davipromo] ${subject}`,
        text: `From: ${name} <${email}>\n\n${message}`,
        html: `<p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p><p>${escapeHtml(message).replaceAll('\n', '<br />')}</p>`,
      });
      emailSent = true;
    } catch {
      // The message is safely stored even if notification delivery fails.
    }
  }
  return json({ ok: true, stored: true, emailSent }, 201);
}

async function requestMagicLink(env, request) {
  const body = await readJson(request);
  const email = clean(body.email, 254).toLowerCase();
  if (!validEmail(email)) throw new HttpError(400, 'A valid email is required.');
  const db = requireDatabase(env);
  const token = randomToken();
  const tokenHash = await hashToken(token);
  const now = Date.now();
  await db.prepare('DELETE FROM auth_tokens WHERE email = ? AND used_at IS NULL').bind(email).run();
  await db
    .prepare('INSERT INTO auth_tokens (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, email, now + TOKEN_DURATION, now)
    .run();

  const origin = new URL(request.url).origin;
  const link = `${origin}/connexion?token=${encodeURIComponent(token)}`;
  try {
    await sendEmail(env, {
      to: email,
      subject: 'Your Davipromo sign-in link',
      text: `Use this link to sign in to Davipromo. It expires in 15 minutes:\n${link}`,
      html: `<p>Use this link to sign in to Davipromo. It expires in 15 minutes.</p><p><a href="${escapeHtml(link)}">Sign in to Davipromo</a></p>`,
    });
  } catch (error) {
    await db.prepare('DELETE FROM auth_tokens WHERE token_hash = ?').bind(tokenHash).run();
    throw error;
  }
  return json({ ok: true });
}

async function verifyMagicLink(env, request) {
  const body = await readJson(request);
  const token = clean(body.token, 200);
  if (!token) throw new HttpError(400, 'A sign-in token is required.');
  const db = requireDatabase(env);
  const tokenHash = await hashToken(token);
  const row = await db
    .prepare('SELECT * FROM auth_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?')
    .bind(tokenHash, Date.now())
    .first();
  if (!row) throw new HttpError(400, 'This sign-in link is invalid or expired.');
  const claimed = await db
    .prepare(
      'UPDATE auth_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?',
    )
    .bind(Date.now(), tokenHash, Date.now())
    .run();
  if (!claimed.meta?.changes) {
    throw new HttpError(400, 'This sign-in link is invalid or expired.');
  }
  return json(await createSession(env, row.email));
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path === '/api/health' && method === 'GET') {
    return json({ ok: true, database: Boolean(env.DB) });
  }
  if (path === '/api/ads' && method === 'GET') {
    return json({ ads: await listAds(env) });
  }
  if (path === '/api/ads' && method === 'POST') {
    return createAd(env, request);
  }
  if (path === '/api/contact' && method === 'POST') {
    return createMessage(env, request);
  }
  if (path === '/api/auth/request' && method === 'POST') {
    return requestMagicLink(env, request);
  }
  if (path === '/api/auth/verify' && method === 'POST') {
    return verifyMagicLink(env, request);
  }
  if (path === '/api/auth/me' && method === 'GET') {
    const session = await getSession(env, request);
    if (!session) throw new HttpError(401, 'Not authenticated.');
    return json({ user: { email: session.email } });
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    const token = bearerToken(request);
    if (token) {
      const db = requireDatabase(env);
      await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await hashToken(token)).run();
    }
    return json({ ok: true });
  }

  const contactMatch = path.match(/^\/api\/ads\/([^/]+)\/contact$/);
  if (contactMatch && method === 'POST') {
    return createMessage(env, request, decodeURIComponent(contactMatch[1]));
  }
  const adMatch = path.match(/^\/api\/ads\/([^/]+)$/);
  if (adMatch) {
    const id = decodeURIComponent(adMatch[1]);
    if (method === 'GET') return json({ ad: mapAdRow(await getAdRow(env, id)) });
    if (method === 'PATCH') return updateAd(env, request, id);
    if (method === 'DELETE') return deleteAd(env, request, id);
  }
  throw new HttpError(404, 'API route not found.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) return await handleApi(request, env);
      if (!env.ASSETS) return new Response('Not found', { status: 404 });
      return await env.ASSETS.fetch(request);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error('Worker request failed', error);
      return json({ error: 'Internal server error.' }, 500);
    }
  },
};
