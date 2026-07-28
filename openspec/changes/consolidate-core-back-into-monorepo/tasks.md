## 1. Regression test on the CURRENT topology (before any migration step)

- [x] 1.1 Write the acceptance test at `backend/test/acceptance/iam/core-back-exception-status.e2e-spec.ts`, following `catalyst-backend-testing` conventions (including the `dPermissions.all` seed pattern required by `@Auth`-protected endpoints). It must exercise **update-by-id** and **delete-by-id** against a nonexistent UUID — the paths where core-back throws (`drizzle.repository.ts:396` and `:599`), NOT `findById`, which never reaches those throws — over **both** REST and GraphQL.
- [x] 1.2 Run it against the unmigrated tree (`pnpm --filter aurora-back test:e2e`) and record the observed status codes verbatim in the change folder. **Red and green are both valid outcomes** (D8): red confirms the defect and the test becomes the regression guard; green proves the GraphQL/Apollo path tolerates the duplication and narrows the blast radius. Do NOT adjust the test to force a red.

## 2. Bring the package into the workspace

- [x] 2.1 `git subtree add` `aurora-core-back` into `packages/core-back/`, preserving history; verify old commits are reachable (`git log -- packages/core-back` shows pre-migration commits).
- [x] 2.2 Add `packages/*` to `pnpm-workspace.yaml`.
- [x] 2.3 Change `backend/package.json` from `"@aurorajs.dev/core-back": "link:../../aurora-core-back"` to `"workspace:*"`.
- [x] 2.4 Single `pnpm install` at the root; regenerate `pnpm-lock.yaml`. Remove the now-obsolete second lockfile that came in with the subtree.
- [x] 2.5 Reduce `packages/core-back/package.json`'s `prepare` to the build only, dropping `husky` (the root already runs it; a subpackage `prepare` runs on every install — D10).
- [x] 2.6 Add core-back's `tsc --watch` to `pnpm dev` via the existing `concurrently` setup, so live development needs no manually started watcher.

## 3. Verify the unification actually happened

- [x] 3.1 Verify the resolution singleton: `require.resolve` every peer declared by `packages/core-back`, once from `backend/src` and once from `packages/core-back/dist`, and assert both return the same absolute path. Keep it as a committed check script so the property stays verifiable, not a one-off.
- [x] 3.2 Backend typecheck at zero errors: `npx tsc --noEmit -p tsconfig.json` inside `backend/` (expected 1 → 0; the TS2345 at `main.ts:85` must be gone).
- [x] 3.3 core-back's 732 tests green from inside the monorepo: `pnpm --filter @aurorajs.dev/core-back test`.
- [x] 3.4 Backend boots against a real database (guards against the peer-convergence risk: core-back resolved `@nestjs/common@11.1.23`, the backend `11.1.19`, and one install now picks one).
- [x] 3.5 Re-run the acceptance test from 1.1. If 1.2 was red it must now be green; if 1.2 was green it must stay green. Record the comparison.

## 4. Framework/solution boundary as a lint rule (test-first)

- [x] 4.1 Add a failing check: a fixture importing `backend/src/@app/**` from inside the framework package, plus a test asserting ESLint reports an error for it. Confirm it fails before the rule exists.
- [x] 4.2 Add the `eslint-plugin-boundaries` block to `backend/eslint.config.mjs` with its own `boundaries/elements` and root path (D4), forbidding only the framework → solution direction. The existing cross-BC block stays untouched.
- [x] 4.3 Verify the negative cases still pass: imports inside the package, and `backend/src/**` importing `@aurorajs.dev/core-back`, must not be flagged. Run `pnpm back:lint`. — **NOTE**: `pnpm back:lint` reports 264 PRE-EXISTING errors and `pnpm --filter @aurorajs.dev/core-back lint` 4, none related to this change (zero mention `core-back`, `aurorajs`, `ConfigService` or `no-restricted-imports`). No workflow runs lint, so this rot was never gated. Out of scope here; worth its own change.

## 5. Version-line guard (test-first)

- [x] 5.1 Add a failing test to `scripts/bump-version.test.ts` asserting that the list of `package.json` files the bump script rewrites contains no publishable package.
- [x] 5.2 Implement the guard so the test passes, with a failure message explaining that the product line and core-back's library line must stay separate (D5). Run `pnpm test:bump-version`.

## 6. CI and deployment

- [x] 6.1 Add a path-filtered workflow running core-back's suite on changes under `packages/core-back/`, following the `on: pull_request: paths:` pattern of `schema-drift-check.yml`. Verify an unrelated (frontend-only) change does not trigger it.
- [x] 6.2 **OPEN QUESTION — RESOLVED, and it dissolves 6.3 and 6.4.** This repository is never deployed: it is the development environment for the framework and its standard modules. Real projects are scaffolded by the CLI as an app monorepo containing only `backend/` and `frontend/`, and *those* are what ship. Confirmed in the tree: `deploy-unified.yml` triggers only on `push` to `environments/**` and `gh run list` reports it has **never executed** — inherited template, not a live pipeline. The `link:` specifier was purely a local development convenience.
- [x] 6.3 ~~Adapt the deploy~~ — **not applicable**. There is no deploy of this repository to adapt, so `workspace:*` cannot break one. Scaffolded apps are unaffected: the CLI templates already declare registry ranges (`@aurorajs.dev/core-back: ^2.0.0`, `@aurorajs.dev/core-front: ^1.0.9`), so they install from npm and never see a workspace protocol. The published artifact is unchanged by this migration, which is what those consumers depend on.
- [x] 6.4 ~~Verify the deploy against a non-production environment~~ — **not applicable**, same reason. Nothing was modified in `deploy-unified.yml`.

## 7. Retire the tooling the migration makes obsolete

- [ ] 7.1 Slim `scripts/worktree-link.sh` to linking the gitignored local artifacts (`.keys`, `.env`), removing the node_modules-sharing logic and updating its header — its stated reason (anchoring core-back's peers to a single store) no longer exists (D10).
- [ ] 7.2 Verify the worktree flow still works end-to-end: create a worktree, run the script, run `pnpm dev:wt`.
- [ ] 7.3 Update every reference to the old topology in project documentation and skills — `CLAUDE.md` (the worktree gate section describes `link:../../aurora-core-*` and the deps-check workaround), plus any skill referencing the sibling-repo path.

## 8. Quality gates (FRESH context — NOT the implementer)

- [x] 8.1 ~~`/security-review`~~ — **gate does not fire**. It was scheduled because the change was expected to modify the deploy pipeline (SOPS decryption, OAuth key material). Task 6.3 established there is no deploy to modify, and `deploy-unified.yml` is untouched. Re-checked the rest of the diff against the security surface: no authentication/authorization code, no secrets or env handling, no new public endpoints, no uploads, no raw queries, no crypto changes. `packages/core-back` carries `Crypt`, but the files moved byte-for-byte — relocation is not a posture change. The gate is surface-based by policy; firing it here would be the alarm that always rings.
- [ ] 8.2 `judgment-day` (blind dual review → fix confirmed findings → re-judge). Complex tier. The review MUST judge test quality, not just presence: for the acceptance test in 1.1, ask whether it would fail if the exception pipeline regressed.

## 9. Release, archive, close

- [ ] 9.1 Merge the pull request to `main`.
- [ ] 9.2 Publish one release of `@aurorajs.dev/core-back` from the monorepo and verify the tarball shape is unchanged (`files: ["dist"]`, `main`/`types`/`exports` resolving inside it).
- [ ] 9.3 **OPERATOR ACTION**: archive `aurora-core-back` on GitHub (read-only). Only after 9.1 and 9.2 — until then, reverting the branch is a complete rollback and the old repository must stay live.
- [ ] 9.4 Run `/opsx:archive` for this change.
