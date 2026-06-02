## 1. Relocate the service into the o-auth BC

- [x] 1.1 `git mv` `backend/src/@aurora/modules/authentication/infrastructure/retention/token-retention.service.ts` and its `.spec.ts` to `backend/src/@app/o-auth/shared/services/` (preserves history). No edits to the service body — pure relocation.
- [x] 1.2 Verify the moved `.spec.ts` needs no import changes: the service is imported by relative path (`./token-retention.service`, moves with it) and the repositories by `@app/o-auth/*` alias (location-independent).
- [x] 1.3 Remove the now-empty `backend/src/@aurora/modules/authentication/infrastructure/retention/` directory (the rest of `infrastructure/` — factory, providers, strategies — stays).

## 2. Update wiring and docs

- [x] 2.1 In `backend/src/@api/o-auth/o-auth.module.ts`, update the `TokenRetentionService` import (line ~8) to `@app/o-auth/shared/services/token-retention.service`. Leave the provider registration unchanged. Do NOT export the cron, do NOT add it to `@app/o-auth/shared/index.ts` nor to the generated `OAuthServices` array.
- [x] 2.2 Update the doc comment in `backend/src/@aurora/modules/authentication/authentication.module.ts` (lines ~15-18) that references where the retention service lives, pointing it at the new BC location.

## 3. Fix the stale skill (Framework mode)

- [x] 3.1 Rewrite the "Is the file infrastructure-only (cron, retention, background tasks)?" decision-tree leaf in `backend/.claude/skills/catalyst-project-structure/SKILL.md`: route crons/background tasks to `@app/<bc>/shared/services/` (the BC that owns the data), registered in the BC's `<bc>.module.ts`. Remove the obsolete `@aurora/modules/authentication/infrastructure/retention/` example that violates HR-PORTS-001.
- [x] 3.2 Run the `catalyst-update-skill-registry` skill to regenerate `.claude/skills/REGISTRY.md` (project sync rule).

## 4. Verification — no regression

- [x] 4.1 Run the moved unit test green: `pnpm --filter aurora-back exec jest token-retention.service` — all 4 tests pass.
- [x] 4.2 Typecheck/build the backend with no path errors: `pnpm --filter aurora-back exec tsc --noEmit` (or the project build) — confirm `@app/o-auth/*` resolves and there is no dangling `@aurora/...retention` import.
- [x] 4.3 Confirm HR-PORTS-001 compliance: `rg "@app/o-auth" backend/src/@aurora/` returns no matches (the inversion is gone).

## 5. Quality gate — fresh context (Medium change)

- [x] 5.1 Run `/code-review` over the change diff in a FRESH context (not the implementer). The review MUST confirm: behavior preserved (test quality — would each test fail if the purge logic broke?), no leftover `@aurora → @app` import, the generated codegen surface untouched, and the skill leaf no longer teaches the violation. Fix confirmed findings before archive.
