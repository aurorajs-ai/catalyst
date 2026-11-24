## 1. Generator — backend write/read path (TDD, `pnpm cli:test`)

- [x] 1.1 RED: add failing CLI tests for the SDL of a `hasCustomFields` module. The output field is `customFieldValues: [<Agg>CustomFieldValue]` (nullable). `<Bc><Module>CustomFieldValueInput { definitionId: ID!, value: JSON }` exists, and `customFieldValues` is present on the create and update-by-id inputs. None of this appears for a non-opted module. Verify the new tests fail.
- [x] 1.2 GREEN: update the GraphQL `.eta` template (and the REST create/update-by-id DTO templates) until 1.1 passes. Verify with `pnpm cli:test`.
- [x] 1.3 RED: add a failing test that no `<bc>-<module>-custom-field-value.resolver.ts` is emitted for an opted-in module, and that the excluded-file list no longer names it. GREEN: delete the stub resolver template and its `getCustomFieldValueExcludedFiles` entry. Verify with `pnpm cli:test`.
- [x] 1.4 RED: add failing tests for the new per-module value repository template: upsert on `(parentId, definitionId)`, delete, find by parent id. It must be emitted only when `hasCustomFields` is set and excluded otherwise. GREEN: add the template and the excluded-file entry. Verify with `pnpm cli:test`.
- [x] 1.5 RED: add failing tests for the per-module value service template (design D2/D3). The rendered output must:
  - resolve through `TOOLS_CUSTOM_FIELD_DEFINITION_READER` with the module `aggregateName`;
  - reject a duplicated `definitionId`;
  - guard each type (TEXT primitive, NUMBER `toFixed(scale)`, DATE parseable, BOOLEAN strict, SELECT/MULTISELECT shape and `listActiveOptionIds` membership);
  - run the create and update required checks over `persisted ⊕ submitted`;
  - throw 400s with `tools.error.customFieldValue*` keys;
  - separate validation (before any transaction) from the write plan (with `tx`).
  GREEN: add the template. Verify with `pnpm cli:test`.
- [x] 1.6 RED: add failing tests for the create and update-by-id handler templates of an opted-in module (design D1):
  - `customFieldValues` is taken off the payload;
  - validation runs before `db.transaction`;
  - `tx` travels in `repositoryOptions.transaction` to the parent service and the value writes;
  - this holds in all three i18n branches (none, embedded, table).
  GREEN: update both templates. Verify with `pnpm cli:test`.
- [x] 1.7 RED: add failing tests that the `createBatch` and `upsert` handler templates of an opted-in module throw a 400 when an item carries a non-empty `customFieldValues`, strip an empty or absent one, and run no required check (design D4). GREEN: update both templates. Verify with `pnpm cli:test`.
- [x] 1.8 RED: add failing tests for the per-module boot registration provider template. It must call `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR.register(<aggregateName>, <label>)`, be exported through the module's generated provider list, be excluded when the flag is absent, and leave `<bc>.seeder.ts` untouched (design D6). GREEN: add the template and its wiring. Verify with `pnpm cli:test`.
- [x] 1.9 A non-opted module's backend output carries no custom-field construct: each per-template `custom-field-value-*.test.ts` file asserts that a render without `hasCustomFields` is free of the corresponding addition (SDL, DTOs, resolver/handler/service/repository templates, registration provider). Verify with `pnpm cli:test`.

## 2. Generator — frontend templates (TDD, `pnpm cli:test`)

- [x] 2.1 RED: add failing tests for the frontend GraphQL document and resolver templates of an opted-in module. The documents must select the `customFieldValues { id definitionId value* }` subfields, and the detail resolver must add `customFieldValues: true` to `constraint.relations`. GREEN: update both templates. Verify with `pnpm cli:test`.
- [x] 2.2 RED: add failing tests for the form template of an opted-in module. It must inject the `CustomFieldCatalogService` port (imported from `@aurora`, never from the tools domain), render `<au-custom-field-capture-form #customFields>` after the static grid, gate Save on `form().valid() && customFields.valid()`, and add `customFieldValues: customFields.submissionValues()` to the create and update payloads. GREEN: update the template. Verify with `pnpm cli:test`.
- [x] 2.3 RED: add the same failing assertions for the form-embed template used by `grid-elements-manager`. GREEN: update the template. Verify with `pnpm cli:test`.
- [x] 2.4 RED: add failing tests for the list template of an opted-in module. It must inject the port, feed `mergeCustomFieldColumns` into the columns, pass `resolveCustomFieldFilter` as `resolveFilter`, and add `CustomFieldSearchColumn`s for searchable definitions. Custom-field columns must not be sortable. GREEN: update the template. Verify with `pnpm cli:test`.
- [x] 2.5 A non-opted module's frontend output carries no custom-field construct: `custom-field-value-form.test.ts`, `custom-field-value-list.test.ts` and `custom-field-value-graphql-and-resolver.test.ts` each assert that a render without `hasCustomFields` is free of the corresponding addition. Verify with `pnpm cli:test`, then `pnpm cli:build` so the local `catalyst` binary runs the new templates.

## 3. Frontend framework — catalog port, adapter, scaffold swap (TDD)

- [x] 3.1 RED: add a failing spec for the abstract `CustomFieldCatalogService` port and its local `CustomFieldCatalog` types in `frontend/src/@aurora/components/custom-field-capture-form/`. The spec asserts the public export from the component barrel and that no file in that folder imports the tools domain or `Tools*` types. GREEN: add the port with JSDoc: its contract, and that an app installing `tools` must bind it. Verify with `pnpm --filter aurora-front test -- src/@aurora/components/custom-field-capture-form`.
- [x] 3.2 RED: move the `custom-field-catalog.fetcher.spec.ts` cases into a failing adapter spec in `app/domains/admin/apps/tools/custom-field-definition/data-access/`. It asserts the mapping to the local `CustomFieldCatalog` type. GREEN: implement the adapter from the current fetcher logic, delete the free function and its old spec, and update the data-access barrel and any caller. Verify with `pnpm --filter aurora-front test -- src/app/domains/admin/apps/tools/custom-field-definition`.
- [x] 3.3 Bind `{ provide: CustomFieldCatalogService, useClass: <adapter> }` in `frontend/src/app/aurora.provider.ts`. Verify that `aurora.provider.spec.ts` still passes and that the frontend type-check (build) succeeds.
- [x] 3.4 Rewrite the `au-custom-field-capture-form` JSDoc on `dirty` and the class docs. The host must gate Save on BOTH its own form's validity and `customFields.valid()`; remove the "must NOT block saving" statement. Verify with `rg "must NOT" frontend/src/@aurora/components/custom-field-capture-form` returning no hit.
- [x] 3.5 RED: extend the packager test so that the scaffold `aurora.provider.ts` contains neither the tools adapter import nor its binding. GREEN: extend the existing binding swap in `scripts/packager/frontend/application.mjs`. Verify with `pnpm test:packager`.

## 4. Fixture bounded context — schema, generation, migration

- [x] 4.1 Write `blueprint/fixture/custom-field-parent.aurora.yaml` and `blueprint/fixture/custom-field-child.aurora.yaml` per design D8, following the `catalyst-schema` skill (descriptions, mandatory fields, `detailSort`/`span` rows that close at 12). Write `blueprint/fixture/CONTEXT.md` per D8. Verify that both YAMLs load in the next task's generate without errors.
- [x] 4.2 Generate both modules, back and front, with the freshly built CLI (`node packages/cli/bin/run.js generate back|front module --name=fixture/<module>`). Revert any unrelated drift in BC-scope files (`seed.ts`, `navigation.ts`, `icons.providers.ts`) per the `catalyst-cli` skill. Verify that the generated files contain the write path, the registration provider and the frontend wiring, and that `catalyst origin list` shows nothing pending.
- [x] 4.3 Register the fixture schema in `backend/src/@config/drizzle/aurora-drizzle-schema.ts` and update its key-count spec. Wire the fixture module into the app module the way other bounded contexts are wired. Verify with `pnpm --filter aurora-back test -- src/@config/drizzle`.
- [x] 4.4 Generate the migration with `pnpm db:generate` (per the `catalyst-schema-migrations` skill). Check that it creates exactly the five fixture tables, with the UNIQUE `(parentId, definitionId)` and the parent FKs. Verify with `pnpm db:check`.
- [x] 4.5 Add the backend i18n messages for the `tools.error.customFieldValue*` keys (es/en), and the frontend i18n for the fixture labels. Verify that the backend boots (`pnpm --filter aurora-back build`) and the frontend builds (`pnpm --filter aurora-front build`).

## 5. End-to-end proof (`backend/test/acceptance/fixture/`)

- [x] 5.1 Write the e2e per design D9. It boots the full `AppModule` against the real database and seeds a group associated with `FixtureCustomFieldParent` and `FixtureCustomFieldChild`, holding one required TEXT, one NUMBER (`scale: 2`), one SELECT (two options) and one MULTISELECT. Verify that the file compiles and the suite starts.
- [x] 5.2 Cover the write/read scenarios for BOTH entities: create with values, then find-by-id with `relations.customFieldValues` returns the typed rows (NUMBER rounded); update upserts, `null` deletes, and unsubmitted values are untouched. Verify with `pnpm --filter aurora-back test:e2e -- test/acceptance/fixture`.
- [x] 5.3 Cover the rejection scenarios for both entities:
  - a missing required value on create;
  - a cleared required value on update;
  - a required definition added after creation blocks the update until it is filled;
  - an unknown or unassociated definition;
  - a wrong type;
  - a foreign option;
  - a duplicated `definitionId`;
  - `createBatch` with values → 400.
  Each must leave nothing written. Verify with the same command.
- [x] 5.4 Cover the transaction on the table-i18n parent: a create rejected on a custom-field value leaves neither the base row nor its companion translation row. Verify with the same command.
- [x] 5.5 Cover filtering for both entities. The paginate call nests the `definitionId` + `valueOptionId eq` (and `valueText iLike`) predicate under `customFieldValues`; assert the returned rows AND `count`. Also assert that the boot registration created both entity types in the registry. Verify with the same command.

## 6. Documentation and mirrors

- [x] 6.1 Update `blueprint/tools/CONTEXT.md`: add the four custom-field modules and the capability (write path, required semantics, filtering, registration, catalog port), with the fixture as the live example. Verify by reading it against the specs.
- [x] 6.2 Add a custom-fields section to `backend/.claude/skills/catalyst-tools/SKILL.md`. It covers: when to use `hasCustomFields`, the embedded write path, the required semantics (and the "old records blocked until filled" consequence), bulk rejection, filtering, registration, the `CustomFieldCatalogService` port and its binding, and the fixture as the live example. Extend its `description`/triggers. Verify by reading it against the specs.
- [x] 6.3 Regenerate the skill registry per `.claude/skills/catalyst-update-skill-registry/SKILL.md`. Verify with `pnpm test:skills-index`.
- [x] 6.4 Update `docs/AURORA-CATALYST-BRIEF.md` (the "Custom fields" warning) to say value capture is active through `hasCustomFields`. Verify by reading the edited section.
- [x] 6.5 Regenerate the packager mirrors (`packages/cli/src/templates/frontend/application/**` for the port, adapter-free `aurora.provider.ts` and JSDoc; `packages/cli/src/templates/monorepo/docs/**` for the brief). Verify that the mirror drift check is clean and that `pnpm test:packager` passes.

## 7. Verification gates (fresh context, not the implementer)

- [x] 7.1 SPEC CONFORMITY — read-only verifier in fresh context (Read/Grep/Glob plus Bash for scoped tests). It walks every requirement and scenario in `specs/custom-field-value-generation`, `specs/custom-field-search`, `specs/custom-fields` and `specs/custom-field-value-frontend`, and classifies each as implemented, partial or missing, citing file:line and the covering test. Checked boxes are not evidence. Any partial or missing item goes back to implementation before 7.2.
- [x] 7.2 SECURITY REVIEW — run `/security-review` over the change's diff in fresh context. The diff adds public mutation input (`customFieldValues`), server-side validation of client-supplied values and ids, and new endpoints/permissions for the fixture. Fix confirmed findings before 7.3.
- [x] 7.3 FINAL VERIFICATION (Complex) — run `judgment-day`: two blind judges, the orchestrator verifies every severe finding, fix, one scoped re-judge. Add `/code-review high` (Framework mode). The judges must also check test quality: each new test must fail if the logic it covers were broken.
- [ ] 7.4 After `/opsx:archive`, run `/business-rules:promote` to crystallize the new `tools/custom-field` rule (required semantics). Fill its body in Spanish and set it `active`. Verify with `pnpm br:generate && pnpm br:validate`.
