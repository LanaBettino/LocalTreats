/* Vercel serverless function.
   GET  /api/content  -> latest saved website content (404 if nothing saved yet)
   POST /api/content  -> saves new content (needs the admin password) */
const crypto = require('crypto');
const { put, head } = require('@vercel/blob');

const FILE = 'local-treats-content.json';

function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

function validate(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'Content must be an object.';
  if (!d.business || typeof d.business !== 'object') return 'Business section is missing.';
  if (!Array.isArray(d.menu) || !Array.isArray(d.flavours) || !Array.isArray(d.media)) return 'Menu, flavours and media must be lists.';
  if (!d.payment || typeof d.payment !== 'object') return 'Payment section is missing.';
  for (const m of d.menu) if (!m || !Array.isArray(m.items)) return 'Each menu section needs an items list.';
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    try {
      const info = await head(FILE);
      const r = await fetch(info.url + '?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('read failed');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(200).send(await r.text());
    } catch (e) {
      return res.status(404).json({ error: 'No saved content yet.' });
    }
  }

  if (req.method === 'POST') {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return res.status(500).json({ error: 'ADMIN_PASSWORD is not set on the server.' });
    const given = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!given || !safeEqual(given, password)) return res.status(401).json({ error: 'Wrong password.' });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: 'Invalid JSON.' }); } }
    const problem = validate(body);
    if (problem) return res.status(400).json({ error: problem });
    const text = JSON.stringify(body);
    if (text.length > 500000) return res.status(413).json({ error: 'Content is too large.' });

    try {
      await put(FILE, text, {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60
      });
      return res.status(200).json({ ok: true });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Could not save. Check that Blob storage is connected in Vercel.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed.' });
};
