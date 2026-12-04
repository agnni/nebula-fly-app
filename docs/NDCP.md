# NDCP v1.0 — Development continuity
Author: Geovanni Lima | 2026-12-03

## Workflow
1. Verify local branch, HEAD, remote SHA, tracked/untracked changes and actual deployment/database target. Stop on mismatch. Use main for production, develop for integration, task branches when useful.
2. Preserve local work and private backups. Tag approved checkpoints; tags are not database backups. Verify restoration separately.
3. Group read-only audits. Use GitHub and database connectors before requesting local evidence. Request one sanitized ZIP when needed; exclude secrets, user records and private security reports.
4. Implement bounded changes; preserve approved behavior. Record SQL as ordered migrations and seed data separately; test on development before production.
5. Run lint, typecheck, build and relevant functional/negative authorization tests. Record actual results and limitations. Obtain owner approval.
6. Stage explicit paths only, commit, push, verify remote SHA. Update handoff, registry, changelog and test evidence in the same milestone. Never force-push or silently overwrite.
7. Before production: verify environment mapping, private database backup/restore, migration order, regression tests and owner approval. Deploy and smoke-test; rollback code and database independently using reviewed procedures.

## Official domain transition

The owner acquired `nebulafly.app` through Cloudflare Registrar on the Cloudflare Free plan. Domain connection requires its own plan, window and owner approval after V2 migration and Production validation on the existing domain. Follow [the domain transition plan](DEPLOYMENT.md#official-domain-after-v2-validation) for DNS, HTTPS, Auth URLs, redirects, password recovery, continuity of the previous domain and rollback.

Record approval, routing and Auth settings, tests on both origins and the conditions for retiring the fallback in the handoff. V2 now serves `nebulafly.app` as its primary domain, with `nebula-fly-app.vercel.app` available as a fallback. Preserve candidate 04 and the signed RC2 artefact. Any further changes to Cloudflare, Vercel, Supabase Auth or DNS require their own authorization.

## Continuity
Every new session reads AGENTS.md, HANDOFF.md, PROJECT_STATE.md and this document, then checks live Git state. Handoff records base SHA, latest task, evidence, pending work and exact next action. Public docs contain no secrets or actionable vulnerability details. Keep sensitive operational records privately. Update after each milestone, not just at chat end.

## Authorship
Original source: Copyright (c) 2026 Geovanni Lima. SPDX-License-Identifier: MIT. Preserve third-party notices and branding exclusions. Use the owner's configured signing identity and verify the commit and tag individually.
