# Tasks

## 1. Resolver template: no self-cycle

- [x] 1.1 Add a self-referential fixture (a module with a relationship to itself) and a failing test in `packages/cli/test/codegen/frontend/resolver-list-config-import-path.test.ts`: the rendered resolver imports its own `<X>_LIST_CONFIG` from `'./<module>.list-config'`, exactly once, and never from `'../../<module>/data-access'`. Verify: `pnpm --dir packages/cli test` fails on the new cases for the expected reason.
- [x] 1.2 Add the same-module branch to `listConfigPath` in `__module_name__.resolvers.ts.eta` (design D1). Verify: the test of 1.1 passes and the rest of `pnpm --dir packages/cli test` stays green.
- [x] 1.3 Rebuild the CLI (`pnpm cli:build`) and regenerate `iam/tenant` in `frontend/`; reconcile any `.origin` file. Verify: `tenant.resolvers.ts` imports `TENANT_LIST_CONFIG` from `'./tenant.list-config'` and `git diff` touches no other generated file.

## 2. Cycle check

- [x] 2.1 Add `dpdm` 4.3.0 as an exact-version `devDependency` of `frontend/package.json` and the `cycles` script (design D3); run `pnpm install`. Verify: `pnpm --filter aurora-front cycles` exits 0 and `pnpm-lock.yaml` records `dpdm@4.3.0`.
- [x] 2.2 Add the cycle block to `.husky/pre-commit` (design D4), with a comment that names NG0919 and the command to reproduce. Verify: a scratch commit with a provoked two-file cycle under `frontend/src/` is refused and names the cycle; the same commit without the cycle passes; a commit with no frontend `.ts` does not run `cycles`. Undo the scratch commit.
- [x] 2.3 Add one line to the HR-BARRELS-005 text in `blueprint/harness-rules/barrels.md`: the shape is checked by `hr:lint-barrels`, cycles by `pnpm --filter aurora-front cycles`. Verify: `pnpm hr:generate && pnpm hr:validate` pass.
- [x] 2.4 Regenerate the packager mirror (`node scripts/packager/publish.mjs`). Verify: `templates/monorepo/.husky/pre-commit`, `templates/frontend/application/package.json` and the identity `tenant.resolvers.ts` mirror carry the changes, and the packager tests (`node --test scripts/packager/*.test.mjs`) pass.

## 3. Measurement

- [x] 3.1 Run `dpdm` over `frontend/src`, over `packages/cli/src/templates/frontend/packages`, and over a fresh `catalyst new` application (rebuilt CLI from this branch) after `catalyst add identity`. Verify: zero cycles in all three; record the output in the T-477 notes.

## 4. Verification

The change touches `iam/tenant` only as an import path of a generated frontend data loader, not authentication or authorization wiring, so no security-review task is scheduled.

- [ ] 4.1 SPEC CONFORMITY: a read-only verifier in fresh context walks every requirement and scenario of both delta specs and classifies each one as implemented, partial or missing, with file:line and the covering test or measurement. Any partial or missing item returns to implementation before 4.2.
- [ ] 4.2 FINAL verification: `judgment-day` single-judge mode in fresh context over the diff, plus `/code-review medium` because the diff touches `packages/`. The judge also checks that the test of 1.1 fails when the template change is reverted. Fix verified findings.

## Workflow follow-up

- Tick the T-477 acceptance criteria with evidence, then open the PR to `main` with the «Registro de ejecución» block.
- After the merge: `/openspec-archive-change`, the technical-documentation step of `operations.archive.guidance`, and the release notes that tell projects about `cycles`.
