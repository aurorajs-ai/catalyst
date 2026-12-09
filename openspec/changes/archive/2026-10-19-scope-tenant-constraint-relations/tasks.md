## 1. Setup and the auto-increment measurement gate (D7)

- [x] 1.1 In the worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm --dir packages/cli install`; verify `pnpm --filter @aurorajs.dev/core-back test`, `pnpm --filter aurora-back test` and `pnpm cli:test` are green on the untouched branch, and record the three baselines.
- [x] 1.2 TDD — red: in the CLI test of `buildFieldSchemaEntries` (`packages/cli/test/...property-mappers` spec), add a failing case where an `autoIncrement: true` `bigint` property `rowId` yields a scalar entry `{ name: 'rowId', type: 'bigint', readOnly: true }`; verify it fails with `pnpm cli:test`.
- [x] 1.3 Green: in `packages/cli/src/generator/domain/property-mappers.ts` replace `if (prop.autoIncrement) continue;` with emission of a readOnly scalar entry (the `.eta` already prints `readOnly: true`); verify 1.2 passes and no other CLI test changes.
- [x] 1.4 MEASUREMENT GATE: run `pnpm cli:build`, then trial-regenerate with the local binary (`node <worktree>/packages/cli/bin/run.js generate back module --name=business-partner-portal/partner-contact --force`, plus `iam/account` and `common/country` as non-tenant references). Record in the PR description the diff of each `*.field-schema.ts`, and every OTHER file that changes because of the auto-increment entry. Then run the scoped backend unit tests and the partner-contact/supplier-document e2e. Check four effects: `@Format` output of `rowId` (same value and type as before), `@ApplySchema`/`@Sanitize` on create/update payloads (inputs carry no `rowId`; confirm with `sanitize-record.function.ts`'s readOnly branch), and the typed `@api/graphql` and DTO surfaces. **If the diff shows ANY effect on `@Format` or on `@ApplySchema`/`@Sanitize` beyond `rowId` becoming a readOnly scalar entry, STOP implementation and return to the owner with the recorded diff (needs-guidance point; do not work around it).** Revert the two reference modules afterwards (`git checkout` of their files and deletion of their `.origin` files); only partner-contact's regen continues, in group 5.
- [x] 1.5 Rollout scope: the generator change applies to every module on its next regeneration. In this change only partner-contact's field schema is regenerated (group 5). Verify `git status` shows no other `*.field-schema.ts` modified.

## 2. YAML grammar (`aurora-json-schema` repository, own branch and PR)

- [x] 2.1 In `/Users/carlos/Projects/aurora/aurora-json-schema`, branch from its main. Add `traversableInTenantScope` (`type: boolean`) to `relationshipDefinition` of `aurora-2.0.json`, in its authored key order (never run Prettier over it). Its `description` must say: one hop, deny by default for `hasTenant` reads, and the target is not tenant-scoped by it. Verify the file parses as JSON.
- [x] 2.2 Add `test/aurora-2.0/valid-traversable-in-tenant-scope.aurora.yaml` (true on a many-to-one) and `negative_test/aurora-2.0/invalid-traversable-in-tenant-scope.aurora.yaml` (string value), each with the schema pragma line. Validate both with Ajv in strict mode against `aurora-2.0.json` (positive passes, negative fails), run `npm test`, and open the PR.

## 3. core-back: `@TenantConstraint` relation contract (D2, D3, D8)

- [x] 3.1 TDD — red: in `packages/core-back/src/domain/decorators/tenant-scope.errors.spec.ts`, add a failing test for `TenantScopeQueryRejectedError`: `getResponse()` equals `{ statusCode: 400, error: 'Bad Request', translation: 'Errors.TenantScopeQueryRejected', params: { path } }`, and neither the message nor the params carry anything but the path. Run `pnpm --filter @aurorajs.dev/core-back test` and see it fail.
- [x] 3.2 Green: add the error class to `tenant-scope.errors.ts` and export it through the decorators barrel and `src/index.ts`; verify 3.1 passes.
- [x] 3.3 TDD — red: in `tenant-constraint.decorator.spec.ts`, add failing cases (decorated method spy, a fixture FieldSchema with a declared and an undeclared relation, and a target with its own relation). One rejection test per surface — (a) relation key in `where`, also under `and`/`or`/`not`; (b) `relations` entry, relation-node `where` holding a relation key, nested `relations`; (c) dotted `order`; (d) dotted `aggregation.fields[].field` and `groupBy`; (e) each of these in the client `constraint`; (f) dotted aggregate `field` argument via `aggregateFieldIndex` — plus: second hop through a declared relation, an unknown key, a relation key with a leaf-shaped value, a statement that is a string/array/number, an unknown top-level key, a non-array `order`, depth beyond `DEFAULT_MAX_DEPTH`. Every rejection asserts the spy was NOT called and the 400 body, so removing the check fails it. Allowed cases: own scalars, the declared relation in where/relations/order/aggregation, `null`/`undefined` statements, the admin partner-contact shape (`relations: { tenant, businessPartner, account }`, `order` on `businessPartner.tin` and `rowId`, `or` search over `tenant.name`/`account.email`). These assert the composed tenant `and` as today. A missing principal still throws `TenantScopeMisconfiguredError` before classification. Verify the new cases fail.
- [x] 3.4 Green: implement the classifier in `packages/core-back/src/domain/decorators/` (D3; modelled on `masked-property-query.guard.ts`, not shared) and wire it into `TenantConstraint`. Required options are `fieldSchema` and `queryStatementIndex: number | null`; optional ones are `allowedRelations` (default empty) and `aggregateFieldIndex`. The options object becomes mandatory and the JSDoc examples are updated. Verify the whole core-back suite passes with `pnpm --filter @aurorajs.dev/core-back test`, with no `as unknown as` (HR-ACL-001).
- [x] 3.5 Refactor pass with tests green; verify `pnpm --filter @aurorajs.dev/core-back build` compiles and the backend type-check fails ONLY at the 18 existing call sites (expected until groups 5 and 6).

## 4. CLI: traversable relations into every emitted `@TenantConstraint` (D4)

- [x] 4.1 TDD — red: add a CLI test for a helper next to `getTenantProperty` that returns the field-schema relation names of properties with `relationship.traversableInTenantScope === true`. It uses the same naming as `buildFieldSchemaEntries`: FK side → `resolveFieldName`, navigation side → `toCamelCase(prop.name)`. Assert every returned name is a relation entry of `buildFieldSchemaEntries` for the same properties, and `[]` when none is declared. Verify it fails.
- [x] 4.2 Green: add `traversableInTenantScope?: boolean` to `PropertyRelationship` (`packages/cli/src/generator/domain/model.ts`) and implement the helper in `property-filters.ts`, reachable as `it.filters.*`; verify 4.1 passes.
- [x] 4.3 TDD — red: add template rendering tests for the `@api` controller and resolver `.eta` of paginate, get, find, find-by-id, count, sum, max, min, update, update-by-id, delete, delete-by-id and create (where it emits the decorator), and for `additional-@api` query and mutation. A `hasTenant: true` fixture schema declaring one traversable relation must render `fieldSchema: <Aggregate>FieldSchema` imported from `@app/<bc>/<module>/domain/index.js` (HR-BARRELS-004), `allowedRelations: [...]`, the correct `queryStatementIndex` (number or `null`) per signature, and `aggregateFieldIndex: 0` on sum/max/min. A schema with no declaration renders `allowedRelations: []`. Verify the tests fail (follow `packages/cli/.claude/skills/eta-templating/SKILL.md`: each tag owns its whitespace).
- [x] 4.4 Green: update the 30 template emissions (26 `@api` files + 4 emissions in the two `additional-@api` templates) and their import managers; verify 4.3 passes and `pnpm cli:test` is fully green, lint included.
- [x] 4.5 Add the BREAKING entries to `packages/cli/CHANGELOG.md` [Unreleased]: the new key, the emitted options, the deny-by-default behaviour for modules that declare nothing, and the readOnly auto-increment field-schema entry. Verify by reading the section.

## 5. partner-contact: declare and regenerate (AC2, AC4)

- [x] 5.1 In `blueprint/business-partner-portal/partner-contact.aurora.yaml` add `traversableInTenantScope: true` to the `relationship` blocks of `tenantId` (field `tenant`), `businessPartnerId` (field `businessPartner`) and `accountId` (field `account`), following `.claude/skills/catalyst-schema/SKILL.md`; verify the YAML loads with the local CLI.
- [x] 5.2 Run `pnpm cli:build` and `node <worktree>/packages/cli/bin/run.js generate back module --name=business-partner-portal/partner-contact --force`. Reconcile every `.origin` ONE FILE AT A TIME per `.claude/skills/catalyst-cli/SKILL.md`: accept only the hunks of this change (decorator options, field-schema `rowId` entry, imports), reject drift, and revert the BC-scope files (`business-partner-portal.seed.ts`, navigation, icons) unless they are part of this change (HR-CODEGEN-001). Verify `catalyst origin list` is empty and the 14 decorators carry `fieldSchema`, `allowedRelations: ['tenant', 'businessPartner', 'account']` and the right `queryStatementIndex`.
- [x] 5.3 Verify `pnpm --filter aurora-back test` passes, including `business-partner-portal-partner-contact-tenant-isolation.spec.ts`, and the backend compiles.

## 6. supplier-document: core-back takes relations, the BC keeps `notes` (D5, AC3)

- [x] 6.1 Add `fieldSchema: BusinessPartnerPortalSupplierDocumentFieldSchema` (domain barrel import), `queryStatementIndex` (1 for paginate, `null` for find-by-id) and no `allowedRelations` to the four hand-placed decorators in `backend/src/@api/business-partner-portal/supplier-document/{controllers,resolvers}/*-tenant.*.ts`; verify the backend compiles.
- [x] 6.2 TDD — red: rewrite `business-partner-portal-assert-tenant-read-statement.function.spec.ts` to the reduced contract. `notes` in `where` (any `and`/`or`/`not` depth), `order`, `aggregation.fields[].field` and `aggregation.groupBy`, in query and in constraint, gets a 400 `businessPartnerPortal.error.tenantReadStatementNotAllowed`. Aggregation and filters over other own columns are accepted. Relation, unknown-key and shape cases are removed from this spec (core-back covers them). Verify the new `aggregation`/`groupBy` notes cases fail.
- [x] 6.3 Green: reduce `business-partner-portal-assert-tenant-read-statement.function.ts` to the `notes` rule, with `@rule BR-BPP-SUPPLIER-DOCUMENT-010` in its JSDoc (active during this PR; moved to the successor in 12.2). Keep the calls from the paginate and find-by-id tenant handlers. Verify with `pnpm --filter aurora-back test`, including the handler specs.

## 7. Error translation

- [x] 7.1 Add `Errors.TenantScopeQueryRejected` with a `{{path}}` interpolation to `frontend/public/i18n/en.json` and `es.json`, next to `MaskedPropertyNotQueryable`; verify both files parse and the key resolves in the admin UI (group 8.4).

## 8. e2e and admin screen (AC2, AC4, AC3 evidence)

- [x] 8.1 TDD — red: in `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`, seed a legal entity linked to BP_A and BP_B and a partner payment method with an `ES12…` IBAN on BP_B. Add the oracle cases on paginate (`total`), get, find, find-by-id, update (bulk) and delete-by-id, over REST and GraphQL, in the query and in the constraint:
  - `where: { businessPartner: { legalEntities: { businessPartners: { partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } } } }`;
  - `where: { businessPartner: { partnerPaymentMethods: … } }`;
  - `relations: { businessPartner: { relations: { partnerPaymentMethods: true } } }`;
  - `order: [{ field: 'businessPartner.legalEntities.name' }]`.
  
  Assert 400 with `Errors.TenantScopeQueryRejected`, no IBAN, no tenant B id, and B rows unchanged after the write attempts. Run the scoped e2e against the code from before group 3 if practical, or note that without the decorator check the paginate `total` differs; verify the cases fail before group 3 and pass after it.
- [x] 8.2 Add the admin-shape case (AC4). Use the exact statement the admin list sends: `relations: { tenant: true, businessPartner: true, account: true }`, `order` on `businessPartner.tin`, `tenant.name`, `account.email` and `rowId`, and the `or` search over the relation columns. Assert 200 with only tenant A rows and the relations loaded, over REST and GraphQL; verify it passes.
- [x] 8.3 In `supplier-document-tenant-scoping.e2e-spec.ts`, move the relations/IBAN-oracle expectations to `Errors.TenantScopeQueryRejected`. Keep the `notes` expectations on the BC key. Add one case each for `aggregation` on `notes` (400, BC key) and on an own column (accepted). Verify the scoped e2e passes (`pnpm --filter aurora-back test:e2e -- test/acceptance/business-partner-portal/`, `--maxWorkers=4`).
- [x] 8.4 Manual AC4 check: run `pnpm dev` in the worktree. Open the admin partner-contact list: load it, search across the relation columns, sort by `businessPartner.tin`, `tenant.name`, `account.email` and `rowId`, open and save the edit dialog, and use the embedded list inside a business-partner detail. Verify no 400 or toast appears and record the evidence in the PR.

## 9. Documentation (D6)

- [x] 9.1 Document `relationship.traversableInTenantScope` in `.claude/skills/catalyst-schema/types-reference.md` (one hop, deny by default, target not tenant-scoped) with a one-line pointer in `SKILL.md` under Relationship Fields, and the readOnly auto-increment entry wherever the skill describes field-schema output; verify by reading.
- [x] 9.2 Update the tenant section of `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`: the options table (`fieldSchema`, `allowedRelations`, `queryStatementIndex`, `aggregateFieldIndex`), the relation contract and its error, and the inventory corrected to present state (partner-contact `hasTenant: true` with its three declared relations). Present state only; verify against the MODIFIED requirement in `specs/catalyst-nestjs-primitives/spec.md`.
- [x] 9.3 Record both breaking changes for consumers in the core-back release notes for the next major, following `packages/core-back/RELEASE_NOTES-3.0.0.md` (no version bump in this change); verify by reading.
- [x] 9.4 Invoke `catalyst-update-skill-registry` (`.claude/skills/catalyst-update-skill-registry/SKILL.md`) to refresh `.claude/skills/REGISTRY.md`; verify the registry diff names only the edited skills.

## 10. Verification gates

- [x] 10.1 SPEC CONFORMITY, in FRESH context with a read-only verifier (not the implementer): walk every requirement and scenario of the four delta specs and classify each as implemented, partial or missing, with file:line and the covering test. Checked boxes are not evidence. Any partial or missing item goes back to implementation before 10.2.
- [x] 10.2a Fix the confirmed forged-parent-id finding (design D10): `QueryDslValidator` rejects a non-empty `relations` block together with `aggregation` (core-back validator and `DrizzleCriteria` merged-statement specs, e2e REST and GraphQL paginate with the exact exploit), `executeAggregate` drops `relations` from its synthesized statement, delta spec `specs/aurora-query-dsl/spec.md`, release note.
- [x] 10.2 `/security-review` over the change's diff in FRESH context (authorization surface: tenant scoping); fix confirmed findings before 10.3.
- [x] 10.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` (the diff touches `packages/`). Judges check that each new test fails if its logic is removed. Fix verified findings.
- [x] 10.4 Final checks: scoped suites green (`pnpm --filter @aurorajs.dev/core-back test`, `pnpm --filter aurora-back test`, `pnpm cli:test`, the scoped e2e), Prettier and `pnpm hr:lint-barrels` on the diff, `pnpm br:validate` with 0 warnings.

## 11. Close

- [x] 11.1 Regenerate the packager mirror with `node scripts/packager/publish.mjs` and check `git status --porcelain -- packages/cli/src/templates/backend packages/cli/src/templates/frontend packages/cli/src/templates/monorepo` (HR-ARTIFACTS-001); commit the mirror diff.
- [x] 11.2 Tick the four T-241 acceptance criteria with evidence:
  - AC1 — tasks 3.3/3.4 tests;
  - AC2 — task 8.1 e2e;
  - AC3 — design D5 plus task 6.3;
  - AC4 — tasks 8.2 and 8.4.
  
  Then open the PR to `main` from `task/T-241`, plus the `aurora-json-schema` PR from 2.2.

## 12. After archive

- [x] 12.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-BPP-SUPPLIER-DOCUMENT-010 and scaffold its successor in `blueprint/business-partner-portal/business-rules/supplier-document.md`. Fill its body (Spanish content), set it `active`, and run `pnpm br:generate && pnpm br:validate` with 0 warnings.
- [x] 12.2 Move the `@rule` citation in `business-partner-portal-assert-tenant-read-statement.function.ts` from BR-BPP-SUPPLIER-DOCUMENT-010 to the successor id, and regenerate the packager mirror after `br:generate`; verify `pnpm br:validate:citations` reports no citation of a derogated rule.
