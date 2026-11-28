# Glide N Groom — appointment planner

Pet spa on wheels scheduler: paste a Google Maps link, pick the package, and it tells you
what time the van can be there. Stops within 10 km of a day's first stop share that day,
the van leaves base at 8:35 AM and must be back by 8:45 PM.

## What's in here

| Path | What it does |
|---|---|
| `public/index.html` | The whole app (one page). |
| `api/state.js` | Saves and loads the schedule so every phone/laptop sees the same bookings. |
| `api/route.js` | Asks Google Maps for the real road distance and drive time, with traffic. |
| `api/resolve.js` | Opens `maps.app.goo.gl` short links so they work too. |

No packages to install. Node 18+ (Vercel's default) is enough.

## Deploy on Vercel (about 15 minutes)

### 1. Put the code on GitHub
1. Create a new **private** repository on github.com (e.g. `glide-n-groom`).
2. Upload everything in this folder (drag-and-drop on GitHub works), keeping the `api` and `public` folders.

### 2. Import it into Vercel
1. Go to vercel.com → **Add New… → Project** → pick the repository.
2. Framework preset: **Other**. Leave build settings empty. Click **Deploy**.

### 3. Add the database (free)
1. In the project, open **Storage** (or **Marketplace**) → **Upstash** → **Redis** → create the free plan and connect it to this project.
2. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.

### 4. Add a Google Maps key (for real drive times)
1. Go to console.cloud.google.com → create a project → **APIs & Services → Library** → enable **Routes API**.
2. **Credentials → Create credentials → API key**. Restrict it: *API restrictions → Routes API only*.
3. Billing must be switched on for the Google project. Google gives a monthly free allowance; a few
   lookups per booking keeps a small business well inside it, but check current pricing on Google's site.

### 5. Set environment variables
Vercel → Project → **Settings → Environment Variables**:

| Name | Value |
|---|---|
| `APP_PASSCODE` | A passcode your team types once per device (keeps customer locations private). |
| `GOOGLE_MAPS_API_KEY` | The key from step 4. |

Then **Deployments → ⋯ → Redeploy** so the variables take effect.

### 6. Use it
Open your `https://<project>.vercel.app` link, enter the passcode, and start booking.
On a phone, use "Add to Home Screen" to keep it like an app.

## Day-to-day use
- **Book**: paste the link, pick pet type, package and add-ons → *Find a time* → *Book this slot*.
- **Edit / move** (✎ on a booking): change package, add-ons, names, or move it to another day (it goes to the end of that day).
- **Change order**: ↑ ↓ on a booking, or **Best route order** on a day to reorder all its stops for the least driving
  (works for up to 8 stops a day). Each day remembers its first booking as the centre point for the 10 km rule,
  so reordering doesn't change which stops belong together.

## How times are worked out
- **Google live**: real road distance and drive time from Google with traffic for that date and time
  (Google only accepts future times; for times already passed it uses current traffic).
- **Google (typed)**: a drive time you typed in yourself — this always wins.
- **estimate**: used only if Google can't be reached: straight-line distance × 1.4 ÷ 25 km/h.
- A 10-minute setup buffer (parking, unloading) is added before each arrival. Change it under *Working rules*.
- The 10 km same-day rule uses the straight-line distance between the map pins.

Without `GOOGLE_MAPS_API_KEY` the app still works using estimates. Without the database it only saves on the one device.
