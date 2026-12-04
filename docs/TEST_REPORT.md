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
