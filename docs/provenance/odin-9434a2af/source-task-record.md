# Nantucket MLS sales motion graphic — 2026

## Task record

- **Objective:** Create a repeatable motion graphic that begins with a Nantucket island silhouette and adds a geolocated pin for every Odin MLS-feed sale as a timeline advances from 2026-01-01 through 2026-11-30.
- **Explicitly excluded:** Assessor deed sales; database writes; changes to the MLS ingest; public deployment or posting; buyer/seller identity; owner names; contact data; automated deduplication of distinct MLS records; unapproved brand claims.
- **Acceptance criteria:**
  - Source records come only from `mls_listing_events` rows whose `status_pool` is `sold` and whose `close_date` is within the inclusive date window.
  - Every exported record has a stable MLS `link_id`, close date, and usable longitude/latitude. Feed coordinates are preferred; linked-parcel point-on-surface is the documented fallback.
  - The renderer shows a Nantucket silhouette, a chronological progress line labeled from January 1 through November 30, one visible pin event per exported MLS record, a live date, and a cumulative count.
  - Coincident records remain separate events. The renderer may visually offset or pulse them but must not silently remove them.
  - The final frame count equals the exported record count. Missing or out-of-window rows fail validation instead of being hidden.
  - A local preview image and MP4 can be reproduced from the export without a hosted map or runtime Mapbox request.
- **Relevant paths:** `tools/nantucket-sales-motion/**`, this record, and local ignored output under `tmp/nantucket-sales-motion-2026/**`.
- **Dependencies:** Odin parcels database (read only), PostGIS geometry already present in Odin, Node.js, Playwright/Chromium, and FFmpeg (the Playwright-bundled binary is acceptable).
- **Permitted actions:** Read repository files and canonical portfolio guidance; run read-only aggregate/export queries; create local source files and generated media; run focused validation and render checks.
- **Expected result:** A neutral editorial prototype and a reusable export/render pipeline. Brand lockup, exact palette, soundtrack, narration, public copy, and publishing destination remain owner choices.

## Ownership and risk

- **Repository:** `nv/odin`
- **Branch/worktree:** `codex/nantucket-sales-motion-2026` at `/Users/stephenmaury/.codex/worktrees/nantucket-sales-motion-2026/odin`
- **Comparison base:** GitLab `main` at `ec4c540d52ebb4e06cf88de060e7c4a0c0ed2426`
- **Risk:** High under the portfolio policy because the pipeline reads production data, even though it is read-only and exports only public-property facts.
- **Owning writer/executor:** This Codex session on the named `codex/…` branch.
- **Coordinator:** No capable coordinator has been assigned; repository-owner fallback applies.
- **Owner coordination mandate:** The user requested refinement and creation of the motion graphic in this chat on 2026-12-03.
- **Review state:** Pending. A frozen candidate will require an independent Codex review and an independent Claude review of the same final commit before merge.
- **PR/MR:** Pending; none authorized or created in this phase.
- **Monitoring:** Pending; no PR/MR or monitoring registration exists.

## Current source evidence

Read-only Odin MLS checks on 2026-12-03 found 326 `sold` records in the inclusive window, all with feed coordinates and positive close prices. The first close is 2026-01-05 and the last is 2026-11-24. Seven same-parcel/same-day groups contain two records; two of those groups have different close prices, so the initial candidate preserves all 326 records.

## Wrapped narrative revision — 2026-12-03

- **Requested addition:** Give the finished animation a more energetic year-in-review voice and add factual commentary comparing the 2026 total with previous years.
- **Additional acceptance criteria:**
  - Prior-year comparisons use the same MLS source, `sold` status, and January 1–November 30 window as 2026.
  - Comparison values are exported from Odin with the animation data; public copy is derived from those values rather than independently hard-coded.
  - The sequence includes a concise opening, the complete chronological pin map, an apples-to-apples comparison with 2025 and 2024, a peak-month observation, and a final recap.
  - A monthly-closing area graph reveals with the map timeline; it adds seasonality while the counter remains the cumulative measure.
  - The final frame plainly says the release covers data through November, playfully acknowledges the Spotify trend, and promises full-year numbers after the holidays.
  - The existing 326-event map and its geolocations remain unchanged.
  - Comparison copy says what the data establishes without implying total-market coverage outside the Odin MLS feed.
- **Additional exclusions:** Assessor sales, December extrapolation, forecasts, inflation-adjusted claims, causal explanations, music licensing, and use of Spotify trademarks or trade dress.
- **Additional source evidence:** January–November `sold` counts were 298 in 2024, 380 in 2025, and 326 in 2026. Therefore 2026 was 54 closings (14.2%) below 2025 and 28 closings (9.4%) above 2024. September led 2026 with 56 closings.
- **Review impact:** This supersedes the first local candidate. The revised production-data candidate remains high risk and requires fresh independent Codex and Claude reviews on its final SHA before merge.

## Planned verification

1. Export validation: date bounds, `sold` status, unique `link_id`, finite Nantucket coordinates, and source/output count equality.
2. Renderer unit checks for projection, timeline mapping, coincident-event treatment, and final count.
3. Headless render of representative opening, midyear, and final frames.
4. MP4 probe for dimensions, duration, codec, and frame count.
5. Required repository review workflow on the frozen candidate before any merge request is considered complete.
