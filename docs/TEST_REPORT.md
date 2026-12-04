# Test Report
Initial checkpoint reported published by owner. No runtime, build, database restore or authorization tests executed by this documentation package. Record command, environment, SHA, expected/actual outcome and date per milestone.

## LOCAL · Phases 1.8–1.9 · 2026-12-03

Reference `develop` at `8fee854` with unpublished changes. LOCAL Next on 3055 and Supabase on 45321.

| Check | Result |
|---|---|
| Live weather API and Chrome | Forecasts for Ciudad de México and Guadalajara returned HTTP 200 with recent data and Kp. Guadalajara geocoding returned six results. Invalid coordinates returned HTTP 400. |
| Regulations in Chrome | Loading, real empty catalogue, induced connection error and successful retry passed. The populated layout used a temporary browser response only. No regulation data was written. |
| Academy | Chrome rendered 10 configurators and 8 simulators. The fingerprint of the 18 published rows matched the previous milestone. |
| TypeScript, build and diff check | Passed. |
| ESLint | Failed with 45 errors and 25 warnings. Phase 1.7 had 46 errors and 25 warnings. |

Geovanni Lima approved phase 1.7 global Admin V2 access visually and functionally on desktop and mobile. No database restoration, deployments or remote environment tests were performed for phases 1.8–1.9.

## LOCAL · V2 release consolidation 03 · 2026-12-03

| Check | Result |
|---|---|
| ES/EN and responsive navigation | Chrome navigated eight modules in each language at 1440 and 390 px with no horizontal page overflow. English persisted after reload. Admin V2 opened the Academy sector and its localized editor. |
| Controlled disconnect and reconnect | Timer, local VTX reservation, Rate, Battery, Engineering, solar calculation, stored mission points and loaded Freestyle catalogue passed their local checks. Cold navigation and activity submission required a connection. |
| Academy and fixtures | All 18 published rows retained the prior fingerprint. The two synthetic test identities were removed and no test submission remained. |
| Weather and media | LOCAL forecast and geocoding returned HTTP 200 with Kp and six places. Both candidate Steam covers returned HTTP 200 and `image/jpeg`. |
| TypeScript, build and `git diff --check` | Passed. |
| ESLint | Failed with 43 errors and 22 warnings, down from 45 errors and 25 warnings in phases 1.8–1.9. |

## LOCAL · V2 release consolidation 04 · 2026-12-03

| Check | Result |
|---|---|
| Roles and security | Versioned SQL rollback test passed for visitor, pilot, admin and synthetic founder. It covered protected fields, duplicate recovery, seven-day expiry, single use, account state and audit. |
| Session access | Chrome confirmed HTTP 403 from the Data API after revoking the synthetic pilot's session. The administrator verified in Auth and in the database opened the existing Admin V2 and Academy sector. |
| Data integrity | Academy retained all 18 published rows and the prior fingerprint. Freestyle retained 60 IRL and 60 SIM. LOCAL regulations remains empty. Synthetic test records were removed. |
| TypeScript, build and `git diff --check` | Passed. |
| ESLint | Failed with 38 errors and 20 warnings. Consolidation 03 had 43 errors and 22 warnings. |

Founder enrollment and the three Academy content proposals remain pending. The original eight regulations require a reviewed public export.

## LOCAL · V2 release consolidation 05 · 2026-12-03

| Check | Result |
|---|---|
| Admin navigation | Chrome passed delayed authorization on reload, Academy sector restoration at 390 px, account change, sign-out and simulated session revocation with HTTP 403. |
| Founder and exercise flow | Rollback-only SQL passed lifecycle and identity protections, recovery requests, IRL and SIM exercise approval, XP, ranks and rejection. |
| Catalogue and integrity | Three covers and destinations returned HTTP 200. The 18 Academy IDs and all non-media data matched the backup. Existing pilots, submissions and challenges matched their starting fingerprints. |
| Migration sequence | Both LOCAL versions appear in history. DEV prerequisites were tested twice inside a rollback-only LOCAL transaction. |
| TypeScript, build and diff check | Passed. |
| ESLint | Failed with 33 errors and 20 warnings. Consolidation 04 had 38 errors and 20 warnings. |

## LOCAL · V2 release consolidation 06 · 2026-12-03

| Check | Result |
|---|---|
| Regulations seed | Eight rows matched all eleven CSV columns. Replay inserted zero. A synthetic conflict aborted the transaction. |
| Browser | All eight entries, original content, both URLs, order and flags verified in ES and EN at 1440 and 390 px. No horizontal overflow. |
| Data integrity | Academy, the three LOCAL test pilots, submissions and Freestyle retained their fingerprints. |
| TypeScript, build and diff check | Passed. |
| ESLint | Failed with the same 33 errors and 20 warnings as in consolidation 05. |

## Nebula Fly V2.0 RC1 checkpoint · 2026-12-03

Geovanni Lima approved the consolidated visual and functional review in LOCAL. The checkpoint build and TypeScript verification passed. ESLint returned 33 errors and 20 warnings, consistent with consolidation 06. Follow RC1_DEV_INVENTORY.md after approval to validate the mapped DEV environment.

## DEV bootstrap preparation

A clean isolated Supabase stack running PostgreSQL 17.12 passed the baseline, preflight, two signed RC1 migrations and public seed replay. The catalogue contained 18 Academy resources, six ranks, 120 challenges and eight regulations. The API role privilege comparison matched all 21 application tables and 42 functions in LOCAL. The RC1 rollback suite and HTTP checks passed, including ordinary pilot authentication, room creation and rejection of a revoked session. The isolated stack was removed. This run did not test hosted DEV or Vercel Preview.

## Hosted DEV initialization

The hosted checks passed for 21 RLS-enabled application tables, 46 policies, the rollback-only RC1 suite, public REST catalogues, Auth sign-in, official profile creation, ordinary-pilot administrative denial and Storage health. The room RPC accepted an update after a successful Realtime subscription, but the client received no change event within 15 seconds. The subsequent HTTP session-revocation test was skipped when the write tests stopped. All synthetic data was removed. The hosted security advisor reported nine warnings for callable SECURITY DEFINER functions and eight informational findings for policy-free private tables with RLS enabled. The health advisor returned no findings.

## RC1 hardening follow-up

Two distinct synthetic pilots in DEV and LOCAL verified invitation, membership-only reads, an UPDATE received after the Postgres Changes readiness signal, HTTP 403 after revocation and HTTP 200 for the other session. The synthetic rooms and identities were removed. The independent public-RPC session guard passed the LOCAL rollback rehearsal and the signed RC1 suite. TypeScript, production build and ESLint passed. ESLint returned zero errors and zero warnings. Hosted Preview remains pending.

## RC1 visual polish in LOCAL

Chrome loaded ten configurator covers and eight simulator covers. Academy and Spots passed horizontal overflow checks at 320, 375, 390, 440, 768, 1024 and 1440 px. Spots showed the expected guidance at zero, one, two, three and five measurement points. The live elevation profile and RF panel appeared with two points, and the route profile appeared with more points. The contextual help switched from Spanish to English without a reload.

In Admin V2, Chrome showed the bundled AM32 preview and saved an HTTPS cover URL in a synthetic draft. The draft and its synthetic administrator were removed. All 18 original catalogue records matched the starting snapshot.

## Final LOCAL preflight

Geovanni Lima confirmed functional approval of the complete LOCAL application. The final run passed TypeScript, production build, ESLint (zero errors and zero warnings), the signed rollback-only RC1 security suite and a two-pilot Realtime and HTTP revocation test. The npm production dependency audit returned zero findings. The private preflight report records browser coverage, catalogue integrity, candidate file hashes, backup verification and the publication gate for DEV Preview.

## RC2 production preflight

The owner approved RC2 visually in Vercel Preview on desktop and a physical phone. This approval covers visual review. DEV remote Auth and SMTP acceptance remain pending. A fresh isolated Supabase installation passed the signed RC1 security suite before and after the independent hardening migration. Synthetic founder, session revocation and progress preservation checks passed. The additive Academy and rooms candidate passed a V1-shaped room test. A full PROD-shaped cutover and rollback still require rehearsal.

### PROD backup restore · 2026-12-04

The archive matched the owner's checksum and index. A single-transaction restore passed in an isolated PostgreSQL 17.12 container without network access, with archived owners and grants retained. Eleven aggregate fingerprints matched read-only PROD evidence. Auth links, pilot links and all 173 submissions passed referential checks. The avatars bucket and its policies were recovered, with zero stored objects at capture and verification. The disposable container was removed. This verifies the logical recovery point. It does not record a V1-to-RC2 migration, hosted login or SMTP test.


## RC2 final production readiness · 2026-12-04

| Check | Result |
| --- | --- |
| PROD-shaped schema rehearsal | The schema-only restore, atomic bridge and closed verification passed in an isolated PostgreSQL 17.12 container. The pre-open rollback recovered the same selected V1 schema and data fingerprints. A second application passed. |
| Open, hold and re-open | The write boundary worked in SQL. The rollback refused execution after the first opening. |
| Data and access | The signed RC1 test logic passed with distinct synthetic fixture identifiers. SQL checks passed for anonymous Academy access, room isolation, avatar ownership and write hold. The 18 Academy resources, eight regulations, six ranks and 120 challenges were verified. |
| Hosted DEV | Sign-in, get-user, room membership, ready-state Realtime and session revocation passed with two synthetic users. Revoked and other sessions returned HTTP 403 and 200. Cleanup passed. |
| Isolated HTTP window | The first test exposed a private-schema permission error on anonymous Academy reads. Nested guards corrected it without granting private schema access. The final bridge passed PostgREST closure, rollback, opening and forward hold. GoTrue retained a synthetic session, and Storage rejected the held upload before accepting it and returning identical bytes after opening. |
| Gates at rehearsal | DEV SMTP delivery, authenticated Preview acceptance, fresh window backup and operational destination checks were pending at this checkpoint. |


### DEV Auth and SMTP revalidation

| Check | Result |
| --- | --- |
| DEV config and health | Confirmed RC2 Preview redirect, SMTP enabled and Auth health HTTP 200. |
| Isolation | All authenticated test activity was confined to DEV. The public Production bundle referenced PROD. Preview required Vercel SSO. |
| Synthetic signup | HTTP 500, correlated with Gmail SMTP 535. No test identity remained. |
| Recovery and authenticated Preview | A later authorized test verified confirmation, recovery, session handling and fixture cleanup before Production cutover. |


## RC2 Production staging · 2026-12-04

The exact fast-forward from V1 to signed RC2 succeeded. Vercel reported a successful build. The owner confirmed Production / Staged, source main 7318262, skipped domain assignment and HTTP 200 reads against Supabase PROD with 12 pilots and ranking. The unique candidate URL independently returned a Vercel SSO challenge to an anonymous request. The public V1 asset fingerprint was unchanged. The ten SQL checksums passed. Build completed in 24 seconds. The two npm warnings both report an unknown cache-dir environment configuration. This is a future npm compatibility issue and did not prevent this build. The signed SHA still has package.json version 2.0.0-rc.1. This is a metadata discrepancy, while the deployment source is the signed RC2 commit. No migrations or promotion ran.

## V2 Production closeout · 2026-12-04

| Check | Result |
| --- | --- |
| Production deployment | The owner confirmed `7318262` as Current. The public domain returned HTTP 200, and the public bundles referenced Supabase PROD. |
| Database | Steps 30 and 35 committed, A rolled back, and step 60 passed. Independent verification found writes enabled, zero temporary triggers and zero auxiliary locks. |
| Catalogue and stored data | Verified 18 published Academy resources, eight regulations, six ranks, 120 challenges, 12 pilots, 173 submissions and zero Storage objects at verification. |
| Public service checks | HTTP 200 for Academy, pilots, Auth health and Storage health. The immutable calculation endpoint accepted POST after opening. Two independent Realtime WebSocket connections opened successfully. |
| Authenticated smoke tests | The owner confirmed sign-in, historical P001 profile, XP, rank, progress, Admin V2 and room Realtime across authorized clients. |
| Stable tag | The SSH signature of `v2.0.0` passed verification. The tag object and its target were verified on GitHub. The target matches Production commit `7318262`. |
| Recovery point and candidate | Verified all ten SQL checksums for private candidate 04. The final pre-cutover backup passed isolated restoration and SHA-256 verification. All 16 canonical groups and recounted totals matched PROD before opening. |
| Founder checkpoint | The first attempt stopped before commit on the founder check. Verification after cleanup confirmed V1 integrity outside the separately reconciled Auth change. The revised preflight verified the exact P001 match in console B before the successful cutover. |

## Official domain transition · 2026-12-04

| Check | Result |
| --- | --- |
| Primary domain | The owner confirmed desktop and mobile access on `nebulafly.app`. Independent HTTP checks returned 200 over valid TLS and 308 from HTTP to HTTPS on the same host. |
| Fallback and artefact | `nebula-fly-app.vercel.app` returned 200 directly over valid TLS. Both domains served the same nine JavaScript bundles and referenced Supabase PROD. |
| Production Auth | The owner reported all eight tests passed, including signup, email confirmation, password recovery, session persistence and administrator access. |
| Catalogue and cross-origin requests | Both origins passed the browser preflight and read 18 published Academy resources from PROD. |
| Realtime transport | Supabase accepted a WebSocket with each origin and replied to both heartbeats. The read-only publication check confirmed `spot_sessions` in `supabase_realtime`. |
| Authenticated room | The owner confirmed that the functional Realtime room test passed between `nebulafly.app` and `nebula-fly-app.vercel.app`. |

The repository review found the previous host in operational documentation. The application uses the current browser origin for password recovery, with no hardcoded dependency on the previous host. The previous host remains a live fallback.

The owner retained the dedicated Production test account. A read-only check verified its exact Auth link and ordinary pilot role. Room memberships and associated records were preserved. The exit discrepancy is captured as a future [V3 observation](ROADMAP.md#v3-observations).
