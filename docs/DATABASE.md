# Database
Version ordered migrations and sanitized seeds. Academy is complete in LOCAL. Verify actual DEV/PROD targets, private backups and restore before writes. Never publish user data or privileged keys.

RC1 uses two ordered migrations and rollback-only role and exercise tests. It depends on the established Nebula schema, Supabase Auth sessions and PostgREST. LOCAL history was reconciled for `20261204003923`, then `20261204011255` was applied and recorded by Supabase CLI. The latter protects the founder at Auth and resolves the IRL rank key from the existing rank thresholds on future exercise recalculation. It does not recalculate existing profiles during installation.

The approved Academy media patch ran only in LOCAL and the customized Betaflight cover was retained. Structural prerequisites and preflight checks are in `supabase/bootstrap/`. The explicit seed in `supabase/seeds/regulations_original.sql` restored eight original public rows in LOCAL and inserted zero on replay. See RC1_DEV_INVENTORY.md and REGULATIONS_RECOVERY.md.
