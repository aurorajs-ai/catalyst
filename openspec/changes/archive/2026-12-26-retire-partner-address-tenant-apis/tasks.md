# Tasks

No task changes the behavior of hand-written logic, so there is no failing-test task (design.md D4).

## 1. Retire the five APIs

- [x] 1.1 Remove `additionalApis` and the ten `*-partner-address-tenant.*` entries of `excludedFiles` from `blueprint/business-partner-portal/partner-address.module.yaml`; verify that the file parses and that neither key names a tenant variant
- [x] 1.2 Delete the 5 handlers, 5 resolvers and 5 controllers `*-partner-address-tenant.*` and remove their entries from the `@app` and `@api` `partner-address/index.ts` barrels; verify that the 7 standard resolvers and 7 standard controllers are still registered
- [x] 1.3 Remove the five operations and their `# additionalApis` headings from `business-partner-portal-partner-address.graphql`, run `pnpm back:graphql:types`, and verify that the diff of `backend/src/@api/graphql.ts` holds only those five operations
- [x] 1.4 Remove the five documents and their type imports from `partner-address.graphql.ts`, run `pnpm front:graphql:types`, and verify that the diff of `aurora.types.ts` and `aurora.operations.ts` holds only those five operations
- [x] 1.5 Update the two paragraphs of `blueprint/business-partner-portal/CONTEXT.md` that declare the tenant API of `partner-address`, the Purpose of `openspec/specs/business-partner-portal-modules/spec.md` (design.md D3) and the `excludedFiles` example of `backend/.claude/skills/catalyst-handler-composer/references/cli-first-workflow.md`; verify that `git grep -E 'PartnerAddressTenant|partner-address-tenant|partner-address/tenant'` returns only the lock file, this change, archived changes and the board

## 2. Unused test variables

- [x] 2.1 Remove `db` from the destructuring at line 327 of the extraction-field reconciler spec and the `none` constant of the purchase-invoice processing spec; verify that both specs pass with the same number of tests
- [x] 2.2 Verify that `pnpm back:lint` exits 0

## 3. Integration checks

- [x] 3.1 Verify that the backend compiles (`pnpm --filter aurora-back exec tsc --noEmit`), the frontend builds (`pnpm --filter aurora-front build`) and `pnpm --filter aurora-back test src/@app/business-partner-portal/` passes
- [x] 3.2 Check processes, business rules and the user manual of the bounded context against the diff, and record each outcome in T-532
- [x] 3.3 Verify Prettier and `hr:lint-barrels` over the files of the diff
- [x] 3.4 SPEC CONFORMITY: a read-only verifier in fresh context walks every requirement and scenario of the delta spec and classifies each one with evidence; anything partial or missing returns to implementation
- [x] 3.5 FINAL verification: one blind judge (`judgment-day`, single-judge mode) in fresh context over the whole diff; verified findings are fixed
- [x] 3.6 Run `node scripts/packager/publish.mjs` after the last change to a source file and commit the mirror if it changed; verify that a second run leaves `packages/cli/src/templates/` clean

## Workflow follow-up

- Archive the change, then regenerate the mirror again only if the archive touched a mirrored path.
- Record the outcome of the technical documentation step (`operations.archive.guidance`) in T-532.
- Open the PR to `main`.
