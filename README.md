# Okanagan Connect (`okanaganconnect.ca`)

Automated local business directory for **Kelowna & the Okanagan Valley**, built for self-serve business onboarding, **automatic Sharp WebP image resizing & 16:9 cropping**, flexible per-business custom categories, and **Kelowna Chamber of Commerce** member bulk importing.

## Key Features
- **Automatic Image Resizing (`src/imageProcessor.js`):**
  - Logos: Auto-trimmed whitespace, blank-image rejection, centered on a uniform `400×400` WebP square.
  - Cover Photos: Interactive 16:9 drag/zoom framing modal → generates exact `1600×900` hero + `800×450` card thumbnails in WebP (zero letterboxing).
  - Promotional Flyers: Dedicated Special Offers slot kept separate from cover photos.
- **Every Business in Its Own Category:** Pick an existing category or type any new category name during signup or Chamber import; the public directory dynamically hides empty categories and shows live listing counts.
- **Kelowna Chamber Bulk Importer (`/admin/import`):** Quick-add single members, bulk CSV import (with downloadable template), and batch multi-logo auto-resizing & filename matching.
- **Self-Serve Partner Portal (`/become-a-partner`, `/portal`, `/claim/<slug>`):** Instant onboarding wizard, verified ownership claiming, live editing, and customer quote inquiries.

## Running Locally
```bash
npm install
npm start
# Open http://localhost:3456
```

## Production Storage Note
On Vercel serverless, SQLite and `/tmp` uploads are ephemeral across cold starts. For permanent multi-year production data storage across serverless restarts, connect a persistent database (e.g., Supabase Postgres / Neon) and object storage (e.g., Vercel Blob / Supabase Storage).
