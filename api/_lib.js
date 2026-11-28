// Shared helpers for the API routes. Files starting with "_" are not exposed as routes.
import { timingSafeEqual } from 'node:crypto';

export function checkPass(req, res) {
  const expected = process.env.APP_PASSCODE;
  if (!expected) {
    res.status(500).json({ error: 'APP_PASSCODE is not set in Vercel environment variables.' });
    return false;
  }
  const given = String(req.headers['x-passcode'] || '');
  const a = Buffer.from(given), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Wrong or missing passcode.' });
    return false;
  }
  return true;
}

export function noStore(res) {
  res.setHeader('Cache-Control', 'no-store');
}
