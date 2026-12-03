# Nantucket MLS sales motion graphic

A deterministic, data-driven 4:5 motion graphic built from Odin's MLS feed. It does not use assessor deeds or a live map service. The island silhouette is derived from Odin parcel geometry, and each pin is one `mls_listing_events` record in the `sold` pool.

## Storyboard

1. **0:00–0:03 — Open with the number.** “Your island in 326 closings” establishes an energetic year-in-review voice.
2. **0:03–0:19 — Let the year accumulate.** The date travels linearly from January 1 through November 30. Each MLS closing appears at its feed coordinate with a short ring and remains on the island. A restrained monthly-closing area graph reveals above the timeline to show seasonality without duplicating the cumulative counter.
3. **0:19–0:23 — Put the total in context.** An apples-to-apples January–November comparison shows 2026 below 2025 but above 2024.
4. **0:23–0:27 — Name the peak.** September receives a focused callout as the busiest month.
5. **0:27–0:30 — Recap.** The closing count and recorded MLS volume finish the story, followed by a playful note that this release covers data through November and full-year numbers will follow after the holidays.

The vibrant palette and oversized typography create a contemporary “Wrapped” rhythm without copying Spotify trademarks or trade dress. Replace it with an approved public-brand palette only after the publishing brand is chosen; Odin itself is not a public brand.

## Generate the private local export

The JSON contains listing IDs, dates, prices, and coordinates and is written with owner-only permissions. Keep it under ignored `tmp/`; do not commit it.

```bash
NODE_PATH=/path/to/odin/node_modules node tools/nantucket-sales-motion/export-mls-sales.cjs \
  --env /path/to/odin/.env.local \
  --output tmp/nantucket-sales-motion-2026/sales-data.json
```

## Render stills and a WebM master

```bash
NODE_PATH=/path/to/odin/node_modules node tools/nantucket-sales-motion/render-media.cjs \
  --data tmp/nantucket-sales-motion-2026/sales-data.json \
  --output tmp/nantucket-sales-motion-2026/render
```

If the installed Playwright package and browser cache are temporarily out of sync, pass the existing headless Chromium binary with `--chromium /absolute/path/to/chrome-headless-shell`.

Run `--stills-only` for a fast visual check. The video master is 1080×1350 and 30 seconds by default. Use a full FFmpeg build to create the delivery MP4:

```bash
ffmpeg -i nantucket-mls-closings-2026.webm \
  -c:v libx264 -pix_fmt yuv420p -movflags +faststart \
  nantucket-mls-closings-2026.mp4
```

Malloy Studio can be useful for a final branded title or transition overlay, but it should not generate the map or event placement. Keeping the geographic layer in this renderer makes every pin reproducible from the MLS export.

## Focused checks

```bash
node --test tools/nantucket-sales-motion/motion-core.test.cjs
```

The exporter fails on duplicate listing IDs, missing coordinates, out-of-window dates, coordinates outside broad Nantucket bounds, or any disagreement between the exported event count and the annual comparison total. Prior-year commentary uses the same January–November `sold`-listing window as 2026.
