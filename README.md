# leanLoop — Community Waste & Sanitation Intelligence

A prototype civic app for reporting overflowing bins, illegal dumping, and construction waste, mapping complaints by ward, detecting chronic hotspots, auto-routing evidence-backed complaints to contractors/officers, and publishing a ward cleanliness dashboard.

This is a front-end prototype (React + Vite) with all data held in memory and seeded with sample activity on load — there's no backend yet.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Google Maps setup (optional)

The Ward Map tab can show wards as real map pins instead of the schematic grid. To enable it:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/google/maps-apis), create a project if you don't have one, and enable both the **Maps JavaScript API** and the **Places API** (the latter powers the parks search on the dashboard).
2. Create an API key under **Credentials**, and restrict it to your local/deployed domain (recommended, to stop others from using your key/quota).
3. Copy `.env.example` to `.env.local` and paste your key in:
   ```
   VITE_GOOGLE_MAPS_API_KEY=your_actual_key
   ```
4. Restart `npm run dev`.

Without a key, the Ward Map tab automatically falls back to the schematic grid view — nothing breaks, you just won't see the real map. `.env.local` is gitignored, so your key never gets committed.

## Parks search

The City Dashboard tab includes a "Find parks near you" panel covering all of India: pick a state and district (a representative set of major districts is built in), or click "Use my location" to search from your current position via the browser's geolocation API. Results come from the Google Places API within a 5km radius, so this also needs the API key set up above.

## Build for production

```bash
npm run build
npm run preview
```

## Project structure

```
leanloop/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx    # React entry point
    └── App.jsx     # Entire app: report form, ward map, complaints, dashboard
```

## Next steps (for a real deployment)

- Replace the in-memory state with a real API + PostgreSQL/PostGIS backend.
- Replace simulated GPS/photo capture with real device camera and geolocation.
- Replace the schematic ward grid with a real map (Mapbox/Google Maps).
- Move hotspot detection to a scheduled clustering job (e.g. PostGIS DBSCAN).
