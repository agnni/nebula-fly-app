# Project state — 2026-12-03

V2 remains in consolidation. The phase 1.4 reference is `develop` at `8fee854`. The historical V2 checkpoint is `ae01fad` (`checkpoint-v2-20261203`). The documented production baseline is `main` at `44d079c`. The DEV and PROD deployment and database mapping remains unverified.

LOCAL Academy contains the 20-column schema and all 18 original resources published. The catalogue matches the recovered metadata, with one retained custom cover. The two authorization function bodies match the historical snapshot on review. The private table backup passed SHA-256 and offline archive and data checks. Restore testing remains pending.

The phase 1.2 recovery package remains a candidate for new or incomplete installations. No migration, seed, correction, or application change was applied in phase 1.4. See HANDOFF.md and MODULE_REGISTRY.md.

Phase 1.5 verified Academy CRUD and authorization in LOCAL. The author visually approved the recovered catalogue and Admin V2 before phase 1.7. Phase 1.7 implemented global Admin navigation and verified it in LOCAL with synthetic identities. Geovanni Lima approved global access visually and functionally on desktop and mobile. The approved changes remain unpublished.

Phases 1.8–1.9 verified LOCAL weather against the existing live services after authorizing process-level HTTPS egress and implemented the four bilingual regulation catalogue states. LOCAL Academy data remained unchanged. Outstanding issues include two missing simulator covers, 45 lint errors and 25 warnings, and an unconfirmed browser console issue. See TEST_REPORT.md and ROADMAP.md.

V2 release consolidation 03 remains in LOCAL review. ES/EN navigation and Academy administration were checked in Chrome, including language persistence and desktop and mobile widths. The original Academy catalogue remains intact. Two cover replacements were verified and recorded for review. ESLint now reports 43 errors and 22 warnings. Offline tests distinguish in-memory tools and browser-local mission storage from operations that depend on a live connection. V3 priorities in ROADMAP.md remain proposals.

V2 release consolidation 04 records the owner's approval of Weather, Admin V2, tools and ES/EN from the previous phases. RC1 hardening is installed in LOCAL only. Founder enrollment remains pending by owner instruction. Academy remains unchanged and has three proposed media corrections. Freestyle retains 60 IRL and 60 SIM entries. Regulations is empty in LOCAL. The reviewed public export of the eight original entries is required before recovery. RC1 publication remains pending.

V2 release consolidation 05 adds authorized Admin navigation restoration, the verified LOCAL test founder, reconciled migration history and a correction to IRL rank recalculation. The three Academy media fixes were applied only in LOCAL. Pilot records, submissions and challenge fingerprints matched the pre-intervention inventory. The regulations export and authorization for any DEV or PROD execution remain pending.

V2 release consolidation 06 restored the eight original regulations in LOCAL. All eleven fields matched the CSV and replay inserted zero records. The 18 Academy resources and three test pilots remain intact. DEV validation awaits authorization and confirmation of the target schema. See RC1_DEV_INVENTORY.md.

## Nebula Fly V2.0 RC1

The DEV database is initialized with the approved public catalogues and both RC1 migration versions. Realtime delivery and session revocation passed in DEV and LOCAL after waiting for the Postgres Changes readiness signal. The frontend adjustment is in LOCAL and the separate database hardening candidate passed a rollback rehearsal. The signed checkpoint remains unchanged. Hosted Preview needs the separately authorized Vercel variable separation and deployment.

Geovanni Lima approved the consolidated LOCAL candidate visually and functionally. The release identifier is `v2.0.0-rc.1`. DEV validation and verification of deployment triggers are pending. The two RC1 migrations and the eight-row public regulations seed are versioned separately from test identities and private recovery material.

Before the hosted initialization, the DEV bootstrap passed in an empty local Supabase stack, including the signed migrations, public catalogues, API roles, Auth and session revocation. Hosted Preview still requires separate Vercel environment configuration and authorization.

LOCAL visual polish adds nine default configurator covers and localized measurement help. Geovanni Lima approved the entire LOCAL application, including Academy, Spots, the elevation profile, Fresnel, and the new visual help. Final LOCAL validation passed. The next signed checkpoint can be prepared from the reviewed manifest. DEV publication is held until Vercel Preview and Production have separate Supabase settings and the owner authorizes publication.
