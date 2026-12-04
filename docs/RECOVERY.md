# Recovery
Checkpoint-v2-20261203 protects tracked code only. Keep private local copies of untracked patches and encrypted database backups. Verify Git bundle and restore into isolated directory; test database restore separately. No destructive reset or rollback without approval.

## Production domain fallback

`https://nebulafly.app` is the official Production origin. Keep `https://nebula-fly-app.vercel.app` serving the same V2 deployment over HTTPS, with the exact Auth redirect destinations needed for both origins.

If DNS, TLS, routing, confirmation or password recovery fails on the official domain, direct users to the existing Vercel address and verify login, catalogue access and recovery there. Under separate authorization, use the private inventory to restore the relevant DNS, Vercel alias and Supabase Auth settings. Reissue affected test links through the working origin when needed. A domain incident does not require reverting the Production deployment or restoring the database. See the [domain procedure](DEPLOYMENT.md#official-domain-after-v2-validation).

## Controlled test account removal

The owner canceled removal of the designated Production pilot and retained the account for functional testing with ordinary pilot permissions. Preserve its Auth account, profile and associated room records. Keep the identity and evidence private. The following safeguards apply to any future removal that receives separate approval.

Identify the test profile by its pilot UUID and its exact Auth link, and keep both UUIDs and the row inventory in private evidence. Require explicit approval for that identity and each class of records before deletion. Inventory Auth sessions and identities, profile dependencies, room membership and shared room state, Storage and retained audit records. A single account can have dependencies owned by other pilots.

Recheck the scope and create a verified private recovery point before any deletion. Compare the other pilots' Auth links, XP, ranking and progress before and after the approved cleanup. Keep P001 and all other pilots outside the deletion scope. Preserve shared room data and administrative audit records. Stop if any dependency changed, belongs to someone else or cannot be attributed to the test. Recover individual records from a verified private copy only after approval and reconcile changes since the snapshot before considering a full restore.
