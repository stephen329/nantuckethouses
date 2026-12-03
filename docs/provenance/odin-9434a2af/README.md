# Odin animation-source provenance

This directory records the origin of the animation source added to the Nantucket Houses report PR.

- **Source repository:** Odin (`nv/odin` working remote; `stephen329/odin` mirror)
- **Source branch:** `codex/nantucket-sales-motion-2026`
- **Source commit:** `9434a2aff19f0bf9875ee067a57a9c9d7ccd4549`
- **Source comparison base:** `ec4c540d52ebb4e06cf88de060e7c4a0c0ed2426`
- **Copied source:** `tools/nantucket-sales-motion/**`
- **Immutable patch:** `0001-copy-clarify-November-cutoff-in-recap.patch`
- **Source task record:** `source-task-record.md`

The source snapshot includes the read-only Odin exporter and deterministic renderer, but not its private `sales-data.json`, environment file, database credentials, or any row-level MLS output. The exporter remains operationally owned by Odin; it is preserved here so the public deliverable and its exact generating source can be reviewed together. Its `dotenv`, `postgres`, and Playwright runtime dependencies are intentionally not added to the Nantucket Houses application bundle.
