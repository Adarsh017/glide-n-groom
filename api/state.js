// GET  /api/state  -> { state }   (the whole schedule)
// PUT  /api/state  <- schedule JSON
// Stored in Upstash Redis (free tier), added from the Vercel Marketplace.
import { checkPass, noStore } from './_lib.js';

const KEY = 'gng-state';
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(cmd, body) {
  const r = await fetch(`${URL_}/${cmd}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body,
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  return r.json();
}

export default async function handler(req, res) {
  noStore(res);
  if (!checkPass(req, res)) return;
  if (!URL_ || !TOKEN) {
    return res.status(500).json({ error: 'Database not connected. Add Upstash Redis from the Vercel Marketplace.' });
  }
  try {
    if (req.method === 'GET') {
      const { result } = await redis(`get/${KEY}`);
      return res.status(200).json({ state: result ? JSON.parse(result) : null });
    }
    if (req.method === 'PUT') {
      const state = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!state || typeof state !== 'object' || !Array.isArray(state.days)) {
        return res.status(400).json({ error: 'Invalid schedule.' });
      }
      const text = JSON.stringify(state);
      if (text.length > 900_000) return res.status(413).json({ error: 'Schedule too large.' });
      await redis(`set/${KEY}`, text);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(502).json({ error: 'Database error', detail: String(e.message || e) });
  }
}
