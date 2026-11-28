// GET /api/resolve?u=<short Google Maps link>  -> { url }
// Follows maps.app.goo.gl / goo.gl redirects so short share links work.
// Only Google hosts are followed.
import { checkPass, noStore } from './_lib.js';

const ALLOWED = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+|consent\.google\.[a-z.]+)$/i;

export default async function handler(req, res) {
  noStore(res);
  if (!checkPass(req, res)) return;
  let url;
  try { url = new URL(String(req.query.u || '')); } catch { return res.status(400).json({ error: 'Bad link' }); }

  for (let i = 0; i < 6; i++) {
    if (url.protocol !== 'https:' || !ALLOWED.test(url.hostname)) return res.status(400).json({ error: 'Not a Google Maps link' });
    if (/^consent\./i.test(url.hostname) && url.searchParams.get('continue')) {
      try { url = new URL(url.searchParams.get('continue')); continue; } catch { break; }
    }
    if (!/goo\.gl$|g\.co$/i.test(url.hostname)) break; // already a full Google Maps URL
    const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0' } });
    const loc = r.headers.get('location');
    if (!loc) break;
    url = new URL(loc, url);
  }
  return res.status(200).json({ url: url.toString() });
}
