# Verification evidence — `migrate-backend-to-nestjs-12-esm`

Measured on commit `e35721d25`, 2026-09-20. Every row below is a command run on this exact tree, in
this order, with its real exit code and output — no row is filled from `tasks.md`, `measurements.md`
or an earlier run.

| # | Check | Command | Exit | Verdict |
| - | ----- | ------- | ---- | ------- |
| 1 | `core-back` build | `pnpm core:build` | 0 | `tsc` completes with no errors. |
| 2 | Backend build | `pnpm --filter aurora-back build` | 0 | `nest build` completes with no errors. |
| 3a | Asset count — `i18n` | `find backend/dist/src/i18n -type f \| wc -l` vs `find backend/src/i18n -type f \| wc -l` | 0 | 6 vs 6 — match. |
| 3b | Asset count — `database` | `find backend/dist/src/database -type f \| wc -l` vs `find backend/src/database -type f \| wc -l` | 0 | 100 vs 100 — match. |
| 3c | Asset count — `assets` | `find backend/dist/src/assets -type f \| wc -l` vs `find backend/src/assets -type f \| wc -l` | 0 | 3 vs 3 — match. |
| 4a | Boot — native `import()` | `node -e "await import('./dist/src/app.module.js')"` (from `backend/`) | 0 | Resolves silently, no error — no circular-DTO TDZ. |
| 4b | Boot — `require()` interop | `node -e "require('./dist/src/app.module.js')"` (from `backend/`) | 0 | Resolves via Node's `require(esm)` interop (Node 24), returns `[Module: null prototype] { AppModule: [class AppModule] }` — no `ERR_REQUIRE_ESM`. |
| 5 | Backend unit | `pnpm --filter aurora-back test` | 0 | 244 files passed (244), 2157 tests passed (2157). |
| 6 | `core-back` unit | `pnpm core:test` | 0 | 61 files passed (61), 1012 tests passed (1012). |
| 7a | Peer-singleton guard | `pnpm test:peer-singleton` | 0 | 34/34 tests passing (11 suites). |
| 7b | Framework/solution boundary | `pnpm test:boundary` | 0 | 11/11 tests passing (3 suites). |
| 7c | Bump-version guard | `pnpm test:bump-version` | 0 | 36/36 tests passing (10 suites). |
| 8 | Backend e2e (run once) | `pnpm --filter aurora-back test:e2e` | 0 | 20 files passed \| 1 skipped (21), 229 tests passed \| 3 skipped (232) — improves on the Nest 11 baseline (17/21 files, 211/232 tests), zero regressions. |
| 9a | Real boot | `APP_PORT=3999 node dist/src/main.js` (from `backend/`) | n/a (long-running, stopped by this run) | Reaches `[NestApplication] Nest application successfully started`; no `--experimental-*` flag on the process command line; `[DrizzleMigrationsRunner] Drizzle schema migrations up to date.` (no-op, expected — no schema change on this branch). |
| 9b | Health check | `curl -s -o /dev/null -w "%{http_code}" http://localhost:3999/api/health` | n/a | HTTP 200, body `{"status":"ok","version":"0.0.1","timestamp":"..."}`. Process stopped afterward (`kill`); port 3999 confirmed free; port 9080 (pre-existing dev backend) left untouched. |
| 10a | Codemod idempotence — backend | `pnpm esm:specifiers backend/tsconfig.json backend/src backend/test backend/scripts --check` | 0 | "Nothing to rewrite — every specifier is already explicit." |
| 10b | Codemod idempotence — core-back | `pnpm esm:specifiers packages/core-back/tsconfig.json packages/core-back/src --check` | 0 | "Nothing to rewrite — every specifier is already explicit." |
| 11a | Backend lint | `pnpm back:lint` | 1 (expected) | 59 `eslint(no-unused-vars)` errors across 18 files; every one of the 18 files contains the literal string `TODO: implement business logic` (verified by cross-checking the error-file list against `grep -l "TODO: implement business logic"`) — 100% confined to the unimplemented `additionalApis` scaffolds. One separate `typescript(no-base-to-string)` warning (not an error) in `tools-key-value-config.service.ts`, unrelated to the scaffold findings. No finding falls outside the 18 files. |
| 11b | `core-back` lint | `pnpm --filter @aurorajs.dev/core-back lint` | 0 | `oxlint --type-aware src/` — no findings printed. |
| 12 | Cross-BC boundary teeth proof | Seed `@app/tools/...` import by alias in a new file under `backend/src/@app/iam/tag/application/get/`, run `pnpm exec oxlint --type-aware <file>`, remove the file | 0 (oxlint call itself), findings present | Flagged: `boundaries(dependencies): Cross-BC import forbidden: "iam" cannot import from "@app/tools". Route the dependency through a @bridges/ port (HR-BRIDGES-002).` Seed file removed; `git diff`/`git status` clean afterward. |
| 13 | Harness barrels linter | `pnpm hr:lint-barrels` | 2 (expected — informational findings) | 51 total findings matching `HR-BARRELS-[0-9]+`: 10 non-generated + 41 `[generado]`. Matches the branch's own post-repair baseline (task 10.6). |
| 14 | CLI test suite | `pnpm cli:test` | 0 | No hang. 2991 passing / 0 failing, plus a separate lint pass: 75 warnings / 0 errors (pre-existing `max-nested-callbacks`/`max-lines` style warnings, not test failures). |
| 15a | Packager tests | `pnpm test:packager` | 0 | 257/257 tests passing (25 suites). |
| 15b | Catalog tests | `pnpm test:catalog` | 0 | 127/127 tests passing (17 suites). |
| 15c | esm-specifiers tests | `pnpm test:esm-specifiers` | 0 | 32/32 tests passing (6 suites). |
| 15d | Skills-index tests | `pnpm test:skills-index` | 0 | 21/21 tests passing (4 suites). |
| 16 | GraphQL typings drift | `pnpm back:graphql:types` then `git diff --exit-code -- backend/src/@api/graphql.ts` | 0, 0 | "The definitions have been updated."; the diff against the regenerated file is empty — byte-identical. |
| 17a | DB drift check | `pnpm db:check` | 0 | "Sin drift: *.schema.ts está alineado con el snapshot." |
| 17b | DB read query | `pnpm db:query "select 1"` | 0 | Returns `?column? = 1`. |
| 18 | OpenSpec validation | `pnpm exec openspec validate "migrate-backend-to-nestjs-12-esm" --strict` | 0 | "Change 'migrate-backend-to-nestjs-12-esm' is valid." (`npx openspec` does not resolve an executable on this tree — used `pnpm exec openspec` instead, which does.) |
| 19 | Attribution sweep | `git log origin/main..HEAD --format='%h %s%n%b' \| grep -inE "co-authored-by\|generated with\|claude\|noreply@anthropic"` | 1 (no match on the strict terms) | 0 real attribution hits. A case-insensitive `claude` search turns up 8 lines, all references to `.claude/` paths or `CLAUDE.md` files (project configuration), not the assistant name; no `Co-Authored-By`, no `Generated with`, no `noreply@anthropic` anywhere in the branch's commit messages. |
| 20a | Working tree state | `git status --porcelain` | 0 | Empty — clean working tree. |
| 20b | Commits ahead of `origin/main` | `git log --oneline origin/main..HEAD \| wc -l` | 0 | 87 commits. |
| 20c | Diff size vs `origin/main` | `git diff --shortstat origin/main..HEAD` | 0 | 4750 files changed, 27192 insertions(+), 23436 deletions(-). |

## Verification gates

Each gate ran in fresh context. A severe finding was checked against the code before any fix, and
the table above was measured after the last fix.

| Gate | Result |
| --- | --- |
| Spec conformity (read-only verifier) | Every requirement and scenario of the three delta specs implemented; the nine acceptance criteria of T-174 met. Spec text that had fallen behind a recorded decision was corrected. |
| Security review | No finding. Every changed line pair of both specifier sweeps was compared after normalising the suffix: no import was retargeted, including the 12,463 lines under `o-auth`, `iam`, authentication and `@bridges`. |
| Judgment day (two blind judges, three scoped re-judgments) | Approved. Seven verified defects fixed; one CRITICAL refuted by running the command it named. |
| Code review, level high, whole branch diff | Ten findings, all verified. Nine fixed, one recorded as latent (the codemod does not extract side-effect imports; the tree holds none). A scoped judge confirmed the fixes. |

## Known state, not a failure of this change

- `pnpm back:lint` exits non-zero because 18 generated `additionalApis` scaffolds are unimplemented
  (tracked as Backlog task T-175).
- No CI job runs the backend suite on a pull request, so this block is the verification a reviewer
  gets.
- The bare scaffold the CLI ships does not compile as a whole, on this branch and on `origin/main`
  alike (its aggregator files import application modules it does not ship) — the
  `verify-scaffolded-app-builds` OpenSpec change covers it.
