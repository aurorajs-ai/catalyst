## Context

See `proposal.md` (Why) and the delta specs for the required behavior. This section records only the current state that shapes the approach.

- **What the generator already emits for `hasCustomFields`** (`packages/cli/src/generator/domain/custom-field-value.ts` is the single computed source):
  - the satellite table `<bc>_<module>_custom_field_value` (typed value columns; UNIQUE(parentId, definitionId); a real FK to the parent; `definitionId` as a soft reference);
  - the Drizzle relation `customFieldValues` (`relations-builder.ts`) and its FieldSchema relation entry;
  - the GraphQL output type `<Aggregate>CustomFieldValue`, exposed today as non-null `[X!]!`;
  - a stub resolver that returns `[]`.
  There is no value repository, no write path, no frontend template support, and no YAML in `blueprint/` that opts in.
- **Ports.** `IToolsCustomFieldDefinitionReader` (`resolveDefinition`, `listRequiredDefinitions`, `listActiveOptionIds`; fails closed) and `IToolsCustomFieldEntityRegistrar` (`register(entityType, label)`) are wired in `BridgesModule` but have no consumer.
- **Reference implementation.** The reverted IamTag pilot's validation (`git show 04eb72808^:backend/src/@app/iam/tag/application/submit-custom-field-values/{route-custom-field-value-to-column.ts,iam-submit-custom-field-values-tag.handler.ts}`) is the reference for routing, option-membership checks and the required check. It ran as a separate mutation, outside the parent's write.
- **Transactions.** `DrizzleBaseRepository.getConnection` takes a `tx` from `repositoryOptions.transaction`. Generated create/update handlers do not open a transaction today.
- **Filtering.** `DrizzleCriteria` already translates a relation key inside `where` into EXISTS, including `$count`.
- **Input validation.** `@ApplySchema` descends into each item of a `cardinality: 'many'` relation. Each `customFieldValues` input item is checked against the value-row FieldSchema: only `definitionId` is present, so only it is checked. `value` is not declared there and passes through untouched.
- **Input types are shared.** Bulk create reuses `<Bc>Create<Module>Input` and `upsert` reuses `<Bc>Update<Module>ByIdInput` (the GraphQL `.eta` template, lines 340 and 361).
- **Frontend pieces.**
  - `au-custom-field-capture-form` exposes `valid()`, `dirty()` and `submissionValues()`.
  - The data-table helpers (`mergeCustomFieldColumns`, `resolveCustomFieldFilter`, `CustomFieldSearchColumn`, the `resolveFilter` hook) import no tools types and have no caller.
  - The catalog fetcher lives in the tools domain and imports tools list-configs and `Tools*` types.
- **Scaffold.** The packager strips every bounded context and `aurora.types.ts` from the scaffold. It already swaps the `CurrentAccountService` binding in `aurora.provider.ts` (`scripts/packager/frontend/application.mjs:401-463`).

## Goals / Non-Goals

**Goals:**

- Put the whole write path inside the generated create and update-by-id, in one transaction, with one validation point per module.
- Emit nothing new for modules without the flag. A flag-absent assertion in the relevant `custom-field-value-*.test.ts` file(s) keeps this guarantee for each template it touches.
- Prove every behavior end to end on a fixture bounded context that covers both i18n shapes that matter (companion table for the parent, none for the child) and the grid-embedded child.

**Non-Goals:**

- A programmatic write port (T-164), the ENCRYPTED type (T-179), and installing `tools` into a new app (T-170).
- Sorting by a custom field (still rejected, per the `custom-field-search` spec).
- Custom-field support in `createBatch`/`upsert` beyond rejecting values.
- A fixture with embedded i18n.

## Decisions

### D1 — The write path lives in the generated create and update-by-id handlers

**What the handler does.** For a `hasCustomFields` module, the create and update-by-id handler templates:

1. take `customFieldValues` off the payload before the parent service runs, because the parent service maps the payload to the aggregate and must not see it;
2. call the module's value service to validate (D2), all before any write;
3. open `db.transaction` on `DRIZZLE_CONNECTION` and pass `tx` as `handlerMeta.repositoryOptions.transaction` to the parent's create/update service and to the value writes;
4. read back with `findByIdService` after commit, as today.

The i18n-table and i18n-embedded branches keep their current bodies. The only differences are that the transaction wraps them and that they receive `tx`. `@EmitEvent` still fires after `main` returns, so a rolled-back write emits nothing.

**Where the input lives.** `customFieldValues` and the `<Bc><Module>CustomFieldValueInput` type are emitted only when `hasCustomFields` is set. They are declared in the SDL and in the REST create and update-by-id DTOs. Controllers and resolvers stay unchanged because they already pass the payload through.

**Alternatives considered:**

- A separate `submitCustomFieldValues` mutation, as in the pilot. Rejected by the owner: the parent and its values cannot be atomic, and the required check cannot run on create.
- Validating inside the parent service. Rejected: services are persistence-shaped and shared with other callers.

### D2 — One generated value service per module holds validation and persistence

**What the generator emits.** Two new per-module templates, emitted only when `hasCustomFields` is set and otherwise excluded through `getCustomFieldValueExcludedFiles`, the same mechanism used today for the satellite schema:

- **A value repository.** It uses `DrizzleBaseRepository`'s `executeUpsert`, with conflict target `(parentId, definitionId)`, and `executeDelete`. It finds persisted rows by parent id.
- **A value service.** Its main operation takes `parentId`, the submitted items and a mode (`create` or `update`). It:
  1. rejects a duplicated `definitionId`;
  2. resolves each definition through `TOOLS_CUSTOM_FIELD_DEFINITION_READER` with the module's `aggregateName` as `entityType`;
  3. routes each non-null value to its column with type guards (see below);
  4. checks option membership through `listActiveOptionIds`;
  5. runs the required check (D3);
  6. returns a write plan of upserts and deletes;
  7. applies the write plan with the `tx` it receives.

  Steps 1–5 run before the transaction opens. Only step 7 writes.

**Type guards.** They follow the pilot's routing function, with two tightenings the spec requires:

- BOOLEAN accepts only a boolean, where the pilot coerced with `Boolean(value)`;
- SELECT/MULTISELECT check the shape of the value (a string, or an array of strings).

NUMBER uses `toFixed(scale)`, which matches the existing "round to scale" requirement in `custom-fields`.

**Error format.** Errors are `BadRequestException({ message, translation, placeholders })` with keys under `tools.error.customFieldValue*`. The translation key belongs to `tools`, not to the consumer bounded context, so one set of i18n keys serves every consumer.

**Why this counts as one validation point.** T-164 can call this same service from its future port adapter.

**Alternatives considered:**

- A single hand-written routing helper in `@bridges/tools/custom-field/`. Rejected: it would be a new kind of content inside a bridges port folder, which only holds contracts (HR-BARRELS-002). The generator already duplicates handler logic per module by design.
- Putting the helper in `core-back` or `@aurora`. Rejected: it cannot import the port's snapshot type, and `@bridges/tools` is not in the scaffold.

**Testing.** Emission is tested at the `.eta` level with `pnpm cli:test`. Behavior is tested by the fixture e2e (D9), because generated output is never unit-tested over regenerable files.

### D3 — Required semantics: resulting state on update

- **Create:** `required ⊆ submitted non-empty values`. A value counts as missing when it is null, undefined or an empty array. `0`, `false` and `''` count as present, as in the pilot.
- **Update:** the required check runs on `persisted ⊕ submitted`. A submitted non-null value replaces the persisted one, a submitted `null` removes it, and an unsubmitted definition keeps its persisted value.
- **Update without values:** an update that sends no `customFieldValues` still runs the required check, so a newly added required definition blocks it. The owner accepted this consequence.

This behavior is crystallized as a new `tools/custom-field` business rule after archive. BR-TOOLS-CUSTOM-FIELD-004 governs which definitions count, through the reader's array-contains resolution.

**Alternative considered:** checking only the submitted items on update. Rejected: it lets a client delete a required value by sending `null`.

### D4 — Bulk create and upsert reject values instead of dropping them

The generated `createBatch` and `upsert` handlers of a `hasCustomFields` module throw a 400 when any item carries a non-empty `customFieldValues`. They strip an empty or absent field so that the parent service never sees it. They run no required check, so seeders keep working. Dropping the values silently would break golden rule 2.

**Alternative considered:** splitting out dedicated input types. Rejected: it changes every consumer's input surface to serve a path that is out of scope (T-164).

### D5 — The read path is an ordinary eager relation

The stub resolver template and its excluded-file entry are deleted. The SDL output field becomes the nullable `[<Aggregate>CustomFieldValue]`, which matches the one-to-many and many-to-many navigation rationale already written into the template. Hydration uses the existing relation whitelist and the Query DSL `relations` block. The generated frontend detail query requests `relations: { customFieldValues: true }`.

### D6 — Entity registration is a per-module boot provider

A new per-module template emits an `OnApplicationBootstrap` provider. It calls `IToolsCustomFieldEntityRegistrar.register(<aggregateName>, <module label>)`. It is exported through the module's existing generated provider list, which the bounded context's module file already spreads, so it touches neither `<bc>.seeder.ts` nor `<bc>.seed.ts`. It is excluded when the flag is absent.

Why not the bounded context's seeder: that seeder and `<bc>.seed.ts` are rewritten from one module's partial view on every regen, with no `.origin` protection (the blind spot documented in the `catalyst-cli` skill). A per-module file is lock-protected.

### D7 — Frontend: a catalog port, and wiring in the generated form, form-embed and list

This decision also applies HR-PORTS-001.

**The port and its adapter.**

- `@aurora/components/custom-field-capture-form/` gains an abstract `CustomFieldCatalogService` with one method, `fetch(entityType): Observable<CustomFieldCatalog>`.
- `CustomFieldCatalog` is a local structural type: groups, definitions and options, with only the fields the capture form and columns use. It has no `Tools*` imports.
- The current `fetchCustomFieldCatalog` logic moves into an adapter class in the tools domain (`custom-field-definition/data-access/`). The adapter maps the tools types to the local type and replaces the free function and its spec.
- `app/aurora.provider.ts` binds `{ provide: CustomFieldCatalogService, useClass: <adapter> }`.
- The packager's existing binding swap in `scripts/packager/frontend/application.mjs` is extended to remove that import and that binding from the scaffold, and its packager test is extended with it. The scaffold has no tools bounded context, so no binding is correct there.
- The port's JSDoc states the contract and that an app installing `tools` must bind it.

**The generated form and form-embed** (the form-embed is the component used by `grid-elements-manager` for a child):

1. inject the port and fetch the catalog for `aggregateName`;
2. map it to `CustomFieldCaptureGroup[]`, sorted by `group.sort`;
3. render `<au-custom-field-capture-form #customFields>` as a sibling section after the static field grid;
4. gate Save on `form().valid() && customFields.valid()`;
5. add `customFieldValues: customFields.submissionValues()` to the payload.

**Getting the stored values.** The GraphQL documents select `customFieldValues { id definitionId valueText valueNumber valueDate valueBoolean valueOptionId valueOptionIds }`. The detail resolver adds `customFieldValues: true` to `constraint.relations`.

**The generated list** fetches the same catalog and:

- feeds `mergeCustomFieldColumns` into its columns;
- passes `resolveCustomFieldFilter` as `usePaginatedDataTable`'s `resolveFilter`;
- adds `CustomFieldSearchColumn`s for the searchable definitions to `searchableColumnIds`.

**The component's JSDoc.** The statement on `dirty` that an invalid field "must NOT block saving" is replaced by the gating contract.

**Alternative considered:** moving the fetcher into `@aurora`. Rejected: it breaks HR-PORTS-001 (case #3), and it would not compile in the scaffold because the types are regenerated without `tools`. The owner approved the port, the adapter and the packager swap.

### D8 — The fixture bounded context

`blueprint/fixture/custom-field-parent.aurora.yaml`:

- `i18nStrategy: table`, one `isI18n` `name`, `hasCustomFields: true`;
- a `children` one-to-many relation with the `grid-elements-manager` widget;
- `front.embedSupport` as the live production-order-header/position example requires.

`blueprint/fixture/custom-field-child.aurora.yaml`:

- `parentId` many-to-one, a plain `name`, `hasCustomFields: true`, no i18n.

Both keep the default operations, so `createBatch`/`upsert` exist for the rejection case. Both are generated with the CLI (back and front, `--force` on any regen), plus one drizzle-kit migration.

`blueprint/fixture/CONTEXT.md` states that the bounded context proves framework capabilities only and has no business logic, that nothing depends on it, that it adds two menu entries and their permissions, and that removing it means deleting the bounded context plus a drop migration.

It is not in the scaffold: the packager already excludes `src/@app/**`, `src/@api/**`, `test/acceptance/**` and every frontend bounded context tree.

### D9 — E2E test in `backend/test/acceptance/fixture/`

The test boots the full `AppModule` against the real database, following the precedent of `partner-contact-tenant-scoping.e2e-spec.ts`. It seeds, through the tools GraphQL API, a group associated with both entity types. The group holds one required TEXT definition, one NUMBER (`scale: 2`), one SELECT with two options, and one MULTISELECT.

For the parent and for the child it runs: create with values, then read with `relations`, then update (upsert plus `null` delete), then required rejection on create and update, then invalid type/option rejection, then a rolled-back create that leaves no base or companion row, then list filter plus `count` via EXISTS, then `createBatch` rejection.

It lives under `fixture/` so that deleting the bounded context removes its test in the same move. Runner: `pnpm --filter aurora-back test:e2e -- test/acceptance/fixture`.

### D10 — Test strategy and runners

- **TDD for the generator**, red then green, with `pnpm cli:test` (optionally scoped by file with `pnpm --dir packages/cli test -- <file>`). The failing template assertion comes before each template change, alongside the existing `custom-field-value-*.test.ts` suite — a flag-absent case in the file(s) that cover a given template is what keeps a non-opted module byte-identical for it.
- **Hand-written frontend code** (the port, the adapter, the JSDoc): `pnpm --filter aurora-front test -- <path>`.
- **Packager swap:** `pnpm test:packager`.
- **Generated backend/frontend output** is verified by the e2e and by build/type-check (`tsc --noEmit` through each package's build), never by unit tests over generated files.

### D11 — Index names past Postgres' 63-char limit are shortened by the generator

The satellite tables of a long-named module produce index names over 63 characters, and plain truncation makes two names that differ only at the end collapse into one. `indexesManager` now shortens every generated index name that does not fit: a 52-char prefix, `_`, and 10 hex chars of the SHA-256 of the FULL untruncated name (63 chars in total). A name that fits is emitted unchanged, so existing modules generate byte-identical output. The final name is still written literally in the `.schema.ts` and in the migration. No YAML key exists for this: the developer is not expected to know the limit (owner decision, which replaced a short-lived `customFieldValueIndexNames` override).

## Risks / Trade-offs

- **The table-i18n create service may not pass `tx` to the companion insert.** → The e2e scenario "rolled-back create leaves no base or companion row" proves it. If it fails, the fix goes where the problem starts (the service template), not in a handler workaround.
- **A new required definition blocks updates of old records.** → The owner accepted this. It is documented in the new business rule and in the `catalyst-tools` skill.
- **Adding the transaction wrapper changes the shape of create/update handlers for opted-in modules only.** → The create/update handler tests in `custom-field-value-handler-write-path.test.ts` include a flag-absent case pinning that a non-opted module renders unchanged.
- **Bulk rejection can surprise a seeder that passes values.** → That is a visible 400 at the point of misuse, never silent loss.
- **Moving the fetcher into an adapter changes an existing spec file.** → The adapter keeps the fetcher's spec cases.
- **Known consequence for T-170 (installing `tools` into a new app):** that app must add the `CustomFieldCatalogService` binding to `aurora.provider.ts`, because the scaffold ships without it. Nothing is built for T-170 here.
- **Circular barrel imports in generated handlers** (the pilot hit an undefined DI parameter through the module barrel). → Generated imports use leaf paths, as the create/update templates already do.

## Migration Plan

- **One drizzle-kit migration** (`pnpm db:generate`) creates the five fixture tables: parent, parent translation companion, child, and the two value tables (per D8). It is applied at boot.
- **Rollback:** revert the change and add a drop migration for the fixture tables. No existing table changes, because no production entity opts in.
- **Consumers of the generated SDL:** only opted-in modules change, and none exist in production today.
