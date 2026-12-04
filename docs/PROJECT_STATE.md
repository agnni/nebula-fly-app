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

## Nebula Fly V2.0 RC2 production readiness history

The owner approved `v2.0.0-rc.2` in LOCAL and approved its Preview visually on desktop and a physical phone. The owner confirmed the Production and Preview variable separation. The private PROD backup was restored and verified offline on 2026-12-04. At this checkpoint, the release still awaited the V1-to-RC2 rehearsal, permissions review and DEV Auth and SMTP acceptance.


### RC2 final readiness decision

The approved PROD logical backup provided the schema for an offline synthetic rehearsal. The bridge and its rollback before opening passed, including preservation checks for founder linkage, progress, submissions, rooms and storage metadata. The package added the 18 approved Academy records and preserved the other catalogues. DEV password sign-in, membership and revocation passed. SMTP delivery and authenticated Preview acceptance were still pending at this checkpoint.

The corrected bridge passed isolated PostgREST, GoTrue and Storage HTTP tests. The initial readiness decision was NO-GO while the remaining release controls were being verified.


### DEV SMTP release decision

An initial controlled signup returned an SMTP authentication failure. Confirmation, password recovery, an authenticated session and fixture cleanup passed before the Production cutover.


### RC2 staged for Production

The owner approved candidate 04 and the restored backup. Remote `main` advanced to signed RC2 `7318262`. The candidate was staged in Production with domain assignment skipped while V1 served the public domain. The owner verified that the candidate read from PROD before separately authorizing the cutover and promotion.

### Official domain live

`nebulafly.app` is the official Production domain, with Cloudflare DNS and Vercel hosting. The owner verified it on desktop and mobile and confirmed eight Production Auth tests and functional Realtime between both origins. `nebula-fly-app.vercel.app` remains operational as a fallback. Both origins serve the same V2 artefact and use Supabase PROD. See the [deployment plan](DEPLOYMENT.md#official-domain-after-v2-validation).

### V2 live in Production

The signed RC2 deployment at `7318262` is Current on the existing public domain. Production writes opened on 2026-12-04 at 14:23:16 Mexico City time. The independent post-opening SQL checks passed, and the public Academy and Auth health requests returned HTTP 200. The prior-release SQL rollback is unavailable after this opening. Follow the post-opening contingency in the private runbook if needed.

The migration window closed after the owner approved the authenticated Production smoke tests. The database has public writes enabled with zero temporary triggers and auxiliary locks. Independent checks also passed for pilot reads, Storage health and two Realtime WebSocket connections. The signed stable tag `v2.0.0` is published on GitHub and points to the same deployed commit.

Candidate 04 and the private backups are preserved. The approved recovery point passed isolated restore and verification of all 16 canonical groups before cutover. The remaining work is a separately authorized credential rotation window and a future `package.json` metadata correction. Any change to the fallback domain requires separate approval. See [handoff](HANDOFF.md#next-authorized-work).

### V2 transition closeout

The owner canceled removal of the dedicated Production test pilot. The profile and linked Auth account remain active with the ordinary pilot role. The pilot's room memberships and associated records are retained. The domain transition and V2 closeout are complete. The discrepancy observed after leaving a test room is recorded for future V3 review. See [the roadmap observation](ROADMAP.md#v3-observations).

### Optional GA4 live in Production

The owner promoted the signed `ad73b5f` deployment from `main` after confirming the published Firewall rule for the official analytics endpoint. Both domains serve the same current build. Analytics runs only on the official domain after explicit consent. The previous deployment at `7318262` remains available for Instant Rollback and the signed `v2.0.0` tag continues to point to it. No database change was involved. See [Production verification](ANALYTICS.md#production-verification) for the browser, firewall and GA4 report checks.
