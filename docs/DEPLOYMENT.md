# Deployment
Proposed mapping: develop to preview and DEV database; main to production and PROD database. Actual mapping must be verified before deployment. Require approved release, build, migrations, backup and smoke tests.

For the optional GA4 integration, use the [analytics configuration and disable procedure](ANALYTICS.md) during a separately approved application release.

## RC2 release preparation history

The owner confirmed separate Vercel settings for Preview and Production and approved RC2 visually in Preview. The logical Production recovery point passed isolated restoration before cutover. DEV Auth and SMTP acceptance and the rehearsal were completed before the production window. See the private release plan for the historical sequence and evidence.

## RC1 DEV rehearsal

1. Confirm the target is a separately authorized DEV or disposable Supabase project. Use the verified Nebula schema baseline with Auth-managed schemas, Academy, Freestyle and existing private helpers. Restore a schema-only baseline into a disposable environment when required. Keep production data, Auth users, private backups and LOCAL fixtures out of the rehearsal. Compare the baseline against `supabase/bootstrap/rc1_preflight.sql`.
2. If the established DEV baseline is missing Regulations, run `supabase/bootstrap/rc1_regulations_prerequisite.sql`. The bootstrap creates only missing tables with RLS and leaves existing rows and tables intact. Run the read-only preflight and verify it succeeds before executing either migration.
3. Review the migration plan. Apply `20261204003923_rc1_pilot_access_and_recovery.sql` followed by `20261204011255_rc1_founder_auth_protection.sql`. Reconcile history only for a version with corresponding verified objects. LOCAL used history repair for the already installed first version and normal migration application for the second.
4. Follow RC1_DEV_INVENTORY.md. Apply the explicit public regulations seed after the schema on an authorized DEV target. Enroll the verified test founder privately if required. Run the rollback-only role and recovery test with the expected catalogue and verify the UI using synthetic accounts. Media corrections are a separate reviewed content patch.

## Incremental PROD plan

- Obtain owner approval for the exact code version, migrations and distinct content changes. Confirm the mapping and run the preflight against the approved target. Capture an encrypted environment backup and the previous definitions, policies, grants, Auth triggers, session hook and migration history. Verify restoration in an isolated environment before scheduling the release. Record counts and fingerprints for pilots, submissions, challenges, Academy and regulations privately.
- Reconcile drift explicitly, including active historical recovery codes, a pre-existing PostgREST hook and the existing regulation-feedback policies. Confirm RLS and the managed Auth trigger on an equivalent Supabase version in the rehearsal. Do not load the LOCAL database or any test records into PROD.
- Apply only missing RC1 migrations in order, then verify schema, permissions, history and the previous fingerprints. Enroll the verified production founder using FOUNDER_ENROLLMENT.md. Keep the existing regulations in place. Review and authorize separate changes for content; the three media edits were applied in LOCAL only.
- Deploy the approved application after the database checks. Verify visitor, pilot and administrator access; restore-on-reload; catalogue reads; founder protection; the exercise review path; and healthy weather and regulations. Use rehearsal identities for destructive and negative tests. Do not use real pilots as mutation fixtures.
- If the application fails, roll back the application independently and prefer retaining compatible safeguards. If database reversal is needed, stop affected writes. Use the captured definitions to reverse only the RC1 changes in reverse order, restoring grants, trigger and hook configuration and reloading PostgREST. Preserve audit and recovery state from since the change in an approved private export. Keep revoked sessions revoked. Recheck counts, permissions and hashes, and reconcile history only after verification. A full database restore requires separate approval and a plan for transactions written since the backup.


## Completed V2 production window

The owner authorized private candidate 04 and promoted Production from `main` at `7318262`. The signed stable tag `v2.0.0` points to that deployed commit. Writes first opened at 14:23:16 Mexico City time on 2026-12-04. Post-opening verification and the authenticated smoke tests passed, and the temporary guards and auxiliary locks were released.

The first opening closed the pre-opening SQL rollback path. The private `RUNBOOK_PRODUCTION_V2.md` documents step 50 for separately authorized post-opening containment. Preserve candidate 04, the deployed artefact and the stable tag as release evidence.

## Official domain after V2 validation

The owner activated `nebulafly.app` as the official Production domain in a separate window. Cloudflare manages DNS and Vercel serves both HTTPS origins from the existing V2 deployment. The previous domain `nebula-fly-app.vercel.app` remains directly available as a fallback. The owner confirmed eight Production Auth tests and functional cross-domain Realtime. See the [domain transition test report](TEST_REPORT.md#official-domain-transition--2026-12-04).

The following procedure records the domain change controls and applies to any future routing adjustment. Continue serving the previous origin directly until the owner approves a separate redirect or retirement decision.

1. Inventory the existing production domain, Vercel aliases, DNS records and Production Auth URL settings so they can be restored. Confirm the canonical host and whether `www.nebulafly.app` will be supported.
2. In the domain window, associate the new host with the validated V2 Production deployment in Vercel. Use the DNS records Vercel specifies for that project and preserve unrelated records. Verify public DNS resolution and a valid HTTPS certificate for every host in use before changing canonical redirects or Auth URLs. Verify HTTP redirects to HTTPS. [Vercel domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
3. Configure the Supabase Auth Production Site URL for the official HTTPS origin and allow the exact redirect destinations needed on both origins during the transition. Review callback URLs, email templates and any enabled OAuth providers. Test sign-in, sign-up confirmation and password recovery through email delivery, link opening, password update and sign-in with the new password. RC2 requests password recovery using the current browser origin, so test both hosts with authorized test identities. [Supabase Auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Keep the previous domain serving V2 over HTTPS during the transition. Validate old links and session behavior on both origins before enabling redirects. Preserve paths and needed query parameters on ordinary redirects and keep Auth and recovery destinations functional while previously issued links can still be used. Use temporary redirects first for routes verified to be safe. Set the transition period and approve any permanent redirects or retirement after validating both origins.
5. If DNS, HTTPS, Auth or recovery validation fails, restore the previous domain routing and Auth URL settings from the inventory, then verify access and recovery there. Handle this rollback within the domain phase.
