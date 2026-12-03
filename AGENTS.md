<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Nebula Fly — NDCP v1.0
Author and project lead: Geovanni Lima (AGNNI, @agnni.fpv).
Read docs/HANDOFF.md, PROJECT_STATE.md and NDCP.md before changes. Verify branch, HEAD, remote and target environment. Stop on divergence or unexpected tracked edits. Never reset, clean, force-push or deploy production without explicit approval. Group audits; use direct read-only access first. Preserve approved modules. Never commit secrets, user data, private backups or exploitable security findings. Work in develop or an approved task branch. Test, obtain owner approval, stage explicit paths, commit, push, verify remote SHA, update handoff and record migrations before next task. Do not claim tests or backups succeeded without evidence. Preserve third-party notices. See LICENSE and COPYRIGHT.md.

## NDCP - Workspace and signed development

- Project author: Geovanni Lima (AGNNI / @agnni.fpv).
- Active development branch: develop.
- Production branch: main.
- Never publish to main without explicit owner approval.
- Read AGENTS.md and docs/HANDOFF.md before starting work.
- Review docs/PROJECT_STATE.md and docs/MODULE_REGISTRY.md.
- Update documentation after every approved implementation.
- Preserve existing validated functionality.
- Sign commits and release tags using the owner's configured key.
- Verify signatures before considering a checkpoint complete.
- Never commit secrets, private keys, database dumps or raw audit archives.
- Version database migrations and non-sensitive seed data.
- Do not assume that Git backups include database contents.
- Record pending tasks and known issues before changing sessions.

### Local workspace

Root: C:\agnni-apps\Nebula-Workspace

- 01-Installers: new installation packages.
- 02-Audits: audit packages and inventories.
- 03-Historical-Patches: historical development packages.
- 04-Backups: private recovery backups.
- 05-Database: private database backups.
- 06-Releases: approved release packages.
- 07-Logs: installation and validation logs.
- 08-Private: sensitive configuration.

Keep temporary packages outside the active repository.
Never delete historical backups without owner approval.
