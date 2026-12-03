# Nantucket MLS Wrapped 2026

## Task record

- **Objective:** Publish the approved January–November Nantucket MLS motion graphic as a reviewable Nantucket Houses market report.
- **Requested deliverables:** A public report route, a discoverable reports-index card, the final MP4 and poster, concise year-over-year commentary, transparent methodology copy, and the exact animation-source snapshot represented by Odin commit `9434a2af`.
- **Explicitly excluded:** Raw MLS export JSON, exported listing identifiers, exported prices or coordinates, assessor-deed records, December estimates, forecasts, credentials, database access from the public site, data-pipeline behavior changes, automatic publishing, and deployment.
- **Acceptance criteria:**
  - `/market-pulse/reports` links to the new report.
  - `/market-pulse/reports/2026-wrapped` plays the 4:5 MP4 and remains readable on mobile and desktop.
  - Public facts match the frozen Odin export: 326 closings, $1,493,973,812 in recorded MLS volume, 380 closings in 2025, 298 in 2024, and a September peak of 56.
  - Every comparison uses the same January 1–November 30 sold-MLS window.
  - Copy identifies the report as MLS-feed data, not assessor deeds, and promises a full-year update after the holidays.
  - No private row-level export data enters this public repository.
  - `tools/nantucket-sales-motion/**` is an exact source snapshot from Odin commit `9434a2aff19f0bf9875ee067a57a9c9d7ccd4549`; provenance includes the source task record and immutable patch for that commit.
- **Relevant paths:** `src/app/market-pulse/reports/**`, `src/data/nantucket-mls-wrapped-2026.ts`, `public/market-reports/2026-wrapped/**`, `tools/nantucket-sales-motion/**`, `docs/provenance/odin-9434a2af/**`, `.gitignore`, and this record.
- **Dependencies:** The final render and aggregate facts produced by the Odin source candidate; the existing Nantucket Houses design tokens and Next.js application.
- **Permitted actions:** Add the report route and public media, run focused deterministic checks, push a Codex-owned branch, and open a pull request. Deployment and merge are not included.

## Ownership and risk

- **Repository:** `stephen329/nantuckethouses`
- **Branch:** `codex/nantucket-mls-wrapped-2026`
- **Base:** GitHub `main` at `ab4dcc75799987cf9285bf9b116563b5230ec6f8`.
- **Owning writer:** The Codex session requested by the repository owner in the source conversation on 2026-12-03.
- **Coordinator:** No separate coordinator is assigned; repository-owner fallback applies.
- **Risk:** High for the portfolio integration record because the deliverable derives from production MLS data and crosses repositories, although this public candidate contains only aggregate facts and rendered media.
- **Source candidate:** Odin commit `9434a2affc778c26ce55c18331c2fda04759b25e` on `codex/nantucket-sales-motion-2026`.
- **Target candidate:** Recorded after freeze in the pull-request review packet and external cross-repository manifest.
- **Review state:** Required independent review pending on the frozen target candidate and cross-repository manifest.
- **PR and monitoring:** Pending until the candidate is frozen and pushed.

## Planned verification

1. Confirm the committed media digest matches the verified Odin render.
2. Run ESLint against the changed TypeScript routes and data module.
3. Run the production Next.js build.
4. Parse-check the copied source scripts and run the copied deterministic motion-core tests.
5. Render the report route at desktop and mobile widths and visually inspect the video, facts, copy, and navigation.
6. Record the target SHA, comparison base, check results, PR URL, and follow-through state before handoff.
