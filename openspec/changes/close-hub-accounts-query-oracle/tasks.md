## 1. Assertion function (test-first)

- [x] 1.1 Write the FAILING spec `backend/src/@app/hub/app/shared/functions/hub-assert-no-accounts-reference.function.spec.ts`: one rejection per design D2 row (403 + path in `message` and `params`), negative controls that do not throw and leave the input deep-equal to a pre-call clone, and `undefined`; verify it fails with `pnpm --filter aurora-back test '@app/hub/app/shared/functions/hub-assert-no-accounts-reference'`
- [x] 1.2 Implement `hubAssertNoAccountsReference` in `hub-assert-no-accounts-reference.function.ts` and export it from `shared/functions/index.ts`; verify the spec from 1.1 passes with a non-zero test count

## 2. Read handlers (test-first)

- [x] 2.1 Add FAILING cases to the four handler specs (`hub-get-apps`, `hub-find-app`, `hub-find-app-by-id`, `hub-paginate-apps`): a statement referencing `accounts` rejects with 403 and the service mock is not called, for `query` and for `constraint` where the handler takes both; verify they fail
- [x] 2.2 Call `hubAssertNoAccountsReference` on every client statement argument in the four handlers, before `hubSanitizeEagerLoads` and the service call; verify all `@app/hub/app/` specs pass (including the existing sanitize, per-app filter, and `hub-sanitize-eager-loads-vs-relation-order` specs)

## 3. Translations and mirror

- [x] 3.1 Add `Errors.HubAppAccountsNotQueryable` to `frontend/public/i18n/en.json` and `es.json` next to `MaskedPropertyNotQueryable`; verify both files parse as JSON and the key resolves to a string in each
- [x] 3.2 Regenerate the CLI mirror (`node scripts/packager/backend/hub.mjs`, and the frontend i18n counterparts) and verify `git status` under `packages/cli/src/templates` shows only counterparts of files changed in this change

## 4. Documentation

- [x] 4.1 Update `.backlog/docs/PRD-RELACIONES-CRUZADAS.md` section 5 (HUB read boundary rejects `accounts`; general surface open without guarantee; `where` → `relationsFilterToSQL`, `order`/`aggregation` → `resolveColumn`; pointer to this change) and the T-22 row of section 10; verify by reading both sections

## 5. Verification

- [x] 5.1 Run the declared suite `pnpm --filter aurora-back test`, Prettier on the changed files, and `pnpm hr:lint-barrels`; record totals and any pre-existing failure with proof
- [x] 5.2 SPEC CONFORMITY (FRESH context, read-only verifier, NOT the implementer): walk every requirement and scenario in `specs/hub-app-registry/spec.md`, classify each as implemented / partial / missing with file:line and covering test evidence; any partial or missing item returns to implementation before 5.3
- [x] 5.3 `/security-review` over the change's diff, run by the orchestrator in FRESH context (NOT the implementer); fix confirmed findings before 5.4
- [ ] 5.4 `judgment-day` (blind dual review → fix → re-judge), run by the orchestrator in FRESH context (NOT the implementer)
