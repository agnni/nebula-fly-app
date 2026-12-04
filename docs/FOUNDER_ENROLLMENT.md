# Founder enrollment · RC1

Enrollment is an out-of-band operation per environment. Use a verified LOCAL test identity for functional tests. For PROD use the historical pilot record designated privately by the owner and verify that its linked Auth identity is controlled by the owner. Keep the selected identifiers out of versioned files, migration history, console output and shared logs.

1. Check the authorized target, the two RC1 migration versions and the founder protections. Verify within the target that the nominated pilot is unique, active, has role `admin`, and links to a confirmed, enabled Auth identity. Confirm the owner’s control of the authenticated identity privately in PROD.
2. Use privileged database access in one transaction. Lock the pilot and linked Auth row. Fail if their identity or eligibility changed or if a founder is already registered. Call `nebula_private.enroll_pilot_founder` with the verified Auth identifier as a parameter. Check that the singleton links to the nominated pilot and commit. Capture the result as a boolean or count. Do not export the identifier.
3. Validate login and Admin V2 with the verified account and use a rollback-only synthetic scenario to exercise suspension, blocking, archiving, demotion, provider ban, soft deletion and physical deletion. Check that another authenticated user cannot select or replace the founder. Test at both database and application boundaries.
4. Preserve the existing enrollment during promotion. For a recovery after identity loss, require independent owner verification and a reviewed operation with a backup. Keep the original pilot record, progress and relationship history.

Founder enrollment sits outside the migration queue. Neither RC1 migration provisions users or selects a founder automatically. Test accounts are not promoted with the release.
