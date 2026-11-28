// POST /api/route  { from:{lat,lng}, to:{lat,lng}, depart?: ISO time }
//   -> { seconds, meters }   real driving time (with traffic) and road distance from Google.
// Needs GOOGLE_MAPS_API_KEY with the "Routes API" enabled.
import { checkPass, noStore } from './_lib.js';

const ok = (p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
const point = (p) => ({ location: { latLng: { latitude: +p.lat, longitude: +p.lng } } });

export default async function handler(req, res) {
  noStore(res);
  if (!checkPass(req, res)) return;
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return res.status(501).json({ error: 'GOOGLE_MAPS_API_KEY is not set.' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const { from, to, depart } = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body) || {};
  if (!ok(from) || !ok(to)) return res.status(400).json({ error: 'from and to need lat/lng' });

  const body = {
    origin: point(from),
    destination: point(to),
    travelMode: 'DRIVE',
    routingPreference: 'TRAFFIC_AWARE',
  };
  // Google only accepts a departure time in the future; otherwise it uses traffic right now.
  const t = Date.parse(depart);
  if (Number.isFinite(t) && t > Date.now() + 60_000) body.departureTime = new Date(t).toISOString();

  try {
    const r = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
      },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    const route = j.routes && j.routes[0];
    if (!r.ok || !route) return res.status(502).json({ error: (j.error && j.error.message) || 'No route found' });
    return res.status(200).json({ seconds: parseInt(route.duration, 10) || 0, meters: route.distanceMeters || 0 });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
