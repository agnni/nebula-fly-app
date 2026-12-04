# Handoff — 2026-12-03

Phase 1.4 started from `develop` at `8fee854`. The earlier functional checkpoint remains `ae01fad` (`checkpoint-v2-20261203`).

LOCAL Academy has all 18 original resources published, including the visual metadata expected by Admin V2. Betaflight has a customized cover to preserve. The effective authorization function bodies match the historical definitions on review. A private table-only backup was verified offline against the LOCAL inventory. Recovery SQL from phase 1.2 remains prepared and unapplied. Phase 1.4 required no new SQL correction or database changes.

The author's official contact is recorded in AUTHORS.md and CITATION.cff. The local Git email and the Nebula Fly allowed signers principal were updated while preserving the existing public key. The documentation changes are local pending owner review and publication approval.

Phase 1.5 verified Workshop, both catalogue tabs, Academy CRUD and authorization with temporary LOCAL fixtures. The original 18 resources were preserved. The author visually approved the recovered Workshop and Admin V2 before phase 1.7. Two simulator covers still return HTTP 404.

Phase 1.7 adds a global Admin V2 entry in the desktop and mobile header. LOCAL checks covered all eight modules and five sectors at widths from 320 to 1440 px, including return to the previous module and denial for visitor and pilot. TypeScript and build passed. ESLint remains open with 46 errors and 25 warnings. The 18 original resources match the prior inventory.

Geovanni Lima approved the phase 1.7 global Admin V2 access visually and functionally on desktop and mobile. Approval is recorded in DECISIONS.md. The milestone remains local and unpublished.

Phases 1.8–1.9 restored LOCAL weather connectivity with HTTPS egress authorized for the development process. Live forecasts, geocoding and Kp passed. Regulations now shows loading, empty, content and connection-error states with ES/EN copy and retry. LOCAL regulatory tables remain empty. The 18 original Academy resources match the prior inventory.

The owner observed TwoSeven-related browser globals and scripts near the `onUpdate-profile` error. The source remains unconfirmed. No application change was made for that report. Future account and pilot recovery work is listed in ROADMAP.md.

Next, review weather and regulations in LOCAL at http://127.0.0.1:3055/. Preserve process-level HTTPS access when restarting Next locally. Simulator covers and lint remain open. Confirm deployment mapping and obtain separate approval before DEV or PROD work. See NDCP.md.

## V2 release consolidation 03

LOCAL review remains available at http://127.0.0.1:3055/ on `develop` at `8fee854`. V2 interface localization was extended through the existing selector and dictionaries while preserving database content. See I18N.md and TEST_REPORT.md for browser coverage and limits. V3 proposals were recorded in ROADMAP.md.

Two verified Steam cover URLs await approval. The FPV Logic card also points to a different Steam app ID. Academy retains the same 18 published resources and the prior fingerprint. TypeScript, build and the whitespace check passed. ESLint reports 43 errors and 22 warnings. Review the local candidate, decide on the media corrections and remaining lint items, and obtain authorization before publication. Detailed evidence is in `07-Logs/NEBULA_V2_CONSOLIDATION_03.md` in Nebula-Workspace.

## V2 release consolidation 04

The owner approved Weather, Admin V2, the tools and ES/EN from earlier phases. LOCAL is on `develop` at `8fee854` with pending working changes and runs at http://127.0.0.1:3055/. RC1 pilot access migration is installed on LOCAL only. The founder identity is pending by owner instruction. The role matrix and account lifecycle passed with synthetic identities, including a fresh HTTP 403 after session revocation. Account operations remain locked until founder enrollment. See ADMIN.md and DATABASE.md.

The three Academy media changes await approval. Obtain a reviewed public export of the eight regulations from the owner before preparing the seed. Report and detailed verification are in `07-Logs/NEBULA_V2_CONSOLIDATION_04.md`. No remote change or publication has taken place.

## V2 release consolidation 05

LOCAL remains available at http://127.0.0.1:3055/ on `develop` at `8fee854`. The owner approved Admin V2 and pilot management in ES/EN. Admin navigation is restored only after reauthorization and clears on sign-out, account change and access loss. The verified LOCAL test founder is enrolled. Both RC1 migration versions appear in LOCAL history.

The three media corrections were applied to Academy only in LOCAL. The 18 original identifiers and all other content were verified against the backup. The original rules export is pending. See DEPLOYMENT.md for the DEV rehearsal and incremental PROD plan. Full details are in `07-Logs/NEBULA_V2_CONSOLIDATION_05.md`. Obtain authorization before any remote activity.

## V2 release consolidation 06

The owner's export restored all eight public regulations in LOCAL, including original IDs, URLs, order and timestamps. Replay inserted zero rows. Chrome verified all eight entries in ES and EN at 1440 and 390 px. The 18 Academy resources and three LOCAL test pilots retained their fingerprints.

LOCAL is available for final review at http://127.0.0.1:3055/ on `develop` at `8fee854`. TypeScript, build and the whitespace check passed. ESLint remains at 33 errors and 20 warnings. See RC1_DEV_INVENTORY.md and `07-Logs/NEBULA_V2_CONSOLIDATION_06.md`. Obtain authorization before DEV validation.

## Nebula Fly V2.0 RC1

Geovanni Lima approved visual and functional review of the complete LOCAL candidate on 2026-12-03. The checkpoint is identified by `v2.0.0-rc.1` on `develop`. The signed checkpoint verification and recovery location are recorded in the private report `07-Logs/NEBULA_V2_RC1_CHECKPOINT.md`.

LOCAL remains available at http://127.0.0.1:3055/. Next, verify the DEV project, database and automatic deployment mapping against RC1_DEV_INVENTORY.md before requesting authorization to publish. Keep test accounts and all production profiles, progress and founder identity out of the transfer.

The post-checkpoint DEV bootstrap and public seeds passed a clean isolated Supabase installation, the RC1 SQL suite and HTTP authorization checks. Main LOCAL data retained its prior fingerprints. See DEV_BOOTSTRAP.md and the private report `07-Logs/NEBULA_V2_DEV_BOOTSTRAP_REPORT.md`. DEV initialization, Vercel variable separation and the eventual push each require authorization.

The owner authorized Supabase DEV initialization. The baseline, both signed RC1 migrations and both public seeds are installed. Database security checks and the Auth, REST and Storage smoke tests passed. Realtime accepted the room subscription and update, but the client timed out awaiting the change event. Write tests stopped and all synthetic fixtures were removed. Keep Preview on hold pending Realtime diagnosis and the authorized separation of Vercel variables. See `07-Logs/NEBULA_V2_DEV_INITIALIZATION_REPORT.md`.

## RC1 hardening and Realtime

LOCAL and DEV reproduced the room event gap before the Postgres Changes readiness signal. Both delivered events after that signal with distinct synthetic pilots, and a revoked session returned HTTP 403 while the other session remained active. The LOCAL frontend now waits for the stream and refreshes the room snapshot. ESLint reports zero errors and zero warnings. A separate session-guard migration passed the LOCAL rollback rehearsal and awaits approval. Keep Vercel separation and Preview validation under separate authorization. See `07-Logs/NEBULA_V2_RC1_HARDENING_REPORT.md`.

## RC1 visual polish

Geovanni Lima approved the existing Spots elevation profile and RF & Flight Intelligence with Fresnel at exactly two points. LOCAL now includes contextual ES/EN measurement help and nine built-in configurator covers. The approved Betaflight cover stays in use. The visual additions are available at http://127.0.0.1:3055/ for owner review. See `07-Logs/NEBULA_V2_RC1_VISUAL_POLISH_REPORT.md`.

## Final LOCAL consolidation

Geovanni Lima confirmed functional approval of the full LOCAL application and the visual additions. The final preflight records the reviewed file list and private backup. Realtime passed the controlled DEV trial and the final LOCAL trial. Keep the signed RC1 tag, leave the independent SQL candidate outside the automatic migration queue, and obtain authorization to separate the Vercel environments before the first DEV push. See `07-Logs/NEBULA_V2_FINAL_PREFLIGHT.md`.

## RC2 production release preflight history

Geovanni Lima approved RC2 functionally and visually in LOCAL and visually in Vercel Preview on desktop and a physical phone. The owner confirmed that Vercel variables are scoped separately. Preview authentication and SMTP acceptance remain pending. The signed RC2 checkpoint remains the release input.

Public production release is on hold. On 2026-12-04 the private PROD dump passed an offline restore in a networkless container. Auth, pilots, founder P001, progression, catalogues and Storage metadata matched the read-only production comparison. Complete the V1-to-RC2 cutover and rollback rehearsal, close the identified legacy access gaps, and finish DEV Auth and SMTP acceptance before release. See `07-Logs/NEBULA_V2_PRODUCTION_RELEASE_PLAN.md`.


## RC2 final production readiness

The owner approved the private PROD backup and restoration verification. The incremental V1-to-RC2 bridge, pre-open rollback, write hold, re-open and signed RC1 access suite passed in an isolated PostgreSQL clone of the PROD schema with synthetic data. Selected V1 schema fingerprints matched after rollback. An isolated HTTP test detected and corrected an anonymous-read failure in the PostgREST hook. PostgREST, GoTrue and Storage passed with the corrected bridge. DEV Auth, membership, Realtime and session revocation passed, and the two fixtures were removed. DEV email confirmations are enabled, with no additional redirect URLs. SMTP delivery and the authenticated Preview browser flow remain pending.

Review the candidate in `01-Installers/PROD-RC2-RELEASE-CANDIDATE-02` and the private evidence in `07-Logs/NEBULA_V2_FINAL_READINESS.md`. Public release remains on hold pending DEV email delivery, authenticated Preview acceptance and the documented maintenance-window checks. The candidate has been prepared for independent authorization.


### DEV Auth and SMTP revalidation

The owner configured the RC2 Preview redirect and custom SMTP. Read-only checks confirmed the expected DEV settings. The authorized synthetic signup returned HTTP 500 and the DEV Auth logs identified Gmail SMTP 535. No test account remained. Vercel Preview is SSO-protected. The owner was asked to verify the SMTP login and app password in Supabase DEV before the next signup attempt. See `07-Logs/NEBULA_V2_FINAL_READINESS.md`.


## RC2 Production staging handoff

RC2 73182623fcf17f359a7b3ecbd4afc9a32d4e3073 and private candidate 04 are approved. After the owner confirmed that Vercel automatic domain assignment remained disabled, main advanced by fast-forward to that SHA and the Vercel build succeeded. The public V1 asset fingerprint remained unchanged. The new Production deployment passed the Staged, protected URL and PROD Supabase checks documented below. Production database writes and promotion still require separate authorization.

See the private production preflight and RUNBOOK_PRODUCTION_V2.md in 07-Logs for the current staging checkpoint, verification hashes, and recovery commands.


### Historical staging checkpoint

The Production candidate was Ready / Staged from `main` at the signed RC2 SHA. Vercel skipped public domain assignment, the unique URL challenged anonymous access, and the owner verified reads from Supabase PROD, including the pilots and ranking. V1 remained Current during staging. The private preflight preserves the deployment references and the completed authorization sequence.


The two Vercel warnings are duplicate npm notices for an unknown cache-dir setting. The package.json version label also still reads 2.0.0-rc.1 at the signed RC2 SHA. The build succeeded. Track both as non-blocking maintenance items. The private end-of-day report is NEBULA_V2_CIERRE_JORNADA_2026-12-04.md.

### Official domain transition

The owner activated `nebulafly.app` as the official Production domain after V2 migration and Production validation. The owner confirmed all eight Auth tests and functional Realtime between the two origins. `nebula-fly-app.vercel.app` continues serving the same V2 deployment directly as a fallback. See the [deployment plan](DEPLOYMENT.md#official-domain-after-v2-validation), [validation report](TEST_REPORT.md#official-domain-transition--2026-12-04) and [recovery protocol](RECOVERY.md#production-domain-fallback).

### V2 Production opened

On 2026-12-04 at 14:23:16 Mexico City time, the authorized RC2 deployment from `7318262` opened writes in Production. The temporary guards and auxiliary locks were released. The independent step 60 check confirmed 18 Academy resources, eight regulations, six ranks, 120 challenges, 12 pilots, 173 submissions and zero Storage objects at verification. The first opening rules out step 40. Step 50 is available for separately authorized containment. See `07-Logs/NEBULA_V2_PRODUCTION_FINAL_PREFLIGHT.md` for the opening and post-release checks.

Operational closeout passed. The owner verified sign-in, the historical P001 profile, XP, rank, progress, Admin V2 and room Realtime between authorized clients. Independent HTTP checks passed for the public domain, Academy, pilot reads, Auth health and Storage. Both WebSocket transport checks passed. The closing database check confirmed public writes enabled and zero temporary guards or auxiliary locks. The signed stable tag `v2.0.0` is published on GitHub and points to the deployed SHA `73182623fcf17f359a7b3ecbd4afc9a32d4e3073`. The package metadata at that SHA still reads `2.0.0-rc.1`.

### Private recovery evidence and resolved incidents

Candidate 04 is archived privately with all ten SQL checksums verified. Earlier logical backups remain in private storage. The final pre-cutover capture passed SHA-256 checks before and after an isolated PostgreSQL 17.12 restore, and all 16 canonical groups matched the live comparison. The private runbook and preflight hold the backup manifests and recovery evidence.

DEV SMTP confirmation and recovery acceptance were completed. The first Production cutover stopped when the supplied Auth identity failed the founder check. The failed transaction and temporary hold were cleared. The owner-confirmed administrative account removal was reconciled against Auth evidence, and the renewed backup matched the live database. The launcher now requires the exact P001 match in console B before step 04. The successful cutover used the same approved candidate 04.

### Next authorized work

- **Domain.** Keep `nebula-fly-app.vercel.app` serving V2 as a fallback. Use the [recovery protocol](RECOVERY.md#production-domain-fallback) for routing or Auth regressions. Any future redirect or retirement of the fallback requires separate approval.
- **Production test pilot.** The owner canceled removal and designated this account for functional testing in Production with the ordinary pilot role. Preserve the linked Auth account, profile, rooms and associated records. Keep the identity and inventory private. Use the account only for authorized tests.
- **Credential rotation.** PostgreSQL credential rotation and TLS verification were confirmed before the cutover. Schedule the next rotation as separate authorized maintenance. Inventory privileged PostgreSQL, service and SMTP credentials and affected consumers, verify access after each applicable rotation, and keep secret material in private storage.
- **Package metadata.** Update `package.json` from `2.0.0-rc.1` in a separately approved development change. The deployed artefact and stable tag remain the evidence of this release.

V2 closeout is complete. [The room exit observation](ROADMAP.md#v3-observations) is recorded for future review. V3 implementation has no approval in this milestone.

### Optional GA4 handoff

The owner confirmed that both Vercel variables are scoped to Production. The Measurement Protocol secret was rotated and saved as Sensitive. The signed GA4 integration at `ad73b5f` reached `main` by fast-forward and the owner promoted that exact deployment after checking the live Firewall rule. Both public domains now serve `ad73b5f`. Keep `7318262` available for Instant Rollback and preserve the signed `v2.0.0` tag.

The Production smoke passed, including both event names in the GA4 property and HTTP 429 at the configured Firewall threshold. See [Production verification](ANALYTICS.md#production-verification) for the results. Use the [GA4 release procedure](ANALYTICS.md#production-staging-and-promotion) for rollback.
