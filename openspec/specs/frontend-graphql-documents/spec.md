# frontend-graphql-documents

## Purpose

This capability defines the FORM and STATIC ANALYZABILITY contract of the GraphQL documents the frontend module generator emits: one named fragment per aggregate spread into every object-body operation, build-time validation of every document against the backend schema (`documents` + `typescript-operations` in the consumer's `codegen.ts`), per-operation typing via `TypedDocumentNode`, and the removal of the runtime field-composition mechanism (`#FIELDS` / `${fields}` / `parseGqlFields`) it replaces. It is a cross-cutting concern distinct from `frontend-module-generator` (which governs emission of the surrounding module surface — configs, components, routes): this capability governs only the shape and validation of the documents themselves.

## Requirements

### Requirement: Per-aggregate GraphQL fragment replaces the `fields` string

The `<module>.graphql.ts` template SHALL emit exactly one named GraphQL fragment per aggregate — `fragment <AggregateName>Fields on <AggregateName>` — carrying the exact field selection that the removed `export const fields` string carried (own scalars, relation subselection blocks, embedded-i18n `<field>I18n` renaming, and `translatedLocales`), and SHALL NOT emit an `export const fields` string. The fragment MUST be exported as a `DocumentNode` const named `<camelCaseAggregateName>Fields` (e.g. `iamUserFields`). The fragment name MUST be `<AggregateName>Fields` (PascalCase of `aggregateName`), which is globally unique because `aggregateName` is globally unique — a requirement of the operation plugin's global fragment registry.

The selection contract is byte-equivalent to the pre-change `fields` string: no field is added or removed by this change, only its container (a runtime-composable string → a real GraphQL fragment).

#### Scenario: Aggregate emits a single named fragment

- **WHEN** the codegen emits `<module>.graphql.ts` for an aggregate `IamUser`
- **THEN** the file contains `export const iamUserFields = gql\`fragment IamUserFields on IamUser { ... }\``
- **AND** the file does NOT contain `export const fields = \`...\``

#### Scenario: Fragment selection mirrors the former fields string

- **WHEN** the codegen emits the fragment for an aggregate whose former `fields` string selected `id`, an embedded-i18n `labelI18n`, a many-to-one `section { ... }` block, and `translatedLocales`
- **THEN** the fragment body selects exactly those same fields (byte-equivalent selection), differing only by being wrapped in `fragment IamUserFields on IamUser { ... }`

### Requirement: Object-body operations spread the fragment and attach its definition

Every emitted operation whose selection has an object body SHALL spread the aggregate fragment (`...<AggregateName>Fields`) inside its selection AND attach the fragment definition to the operation document by interpolating the fragment const (`${<camelCaseAggregateName>Fields}`) into the `gql` template, so the operation is both statically analyzable at build (graphql-codegen resolves the spread via its global fragment registry) and complete at runtime (Apollo ships the fragment definition over the wire). The operations that spread the fragment are: `getQuery`, `findByIdQuery`, `findQuery`, `createMutation`, `updateByIdMutation`, `updateMutation`, `deleteByIdMutation`, `deleteMutation`, and every additionalApi QUERY.

The following operations MUST NOT spread the fragment because they have no object body: `paginationQuery` (its `rows` is a JSON scalar with no subselection), `insertMutation` (returns `Boolean`), and every additionalApi MUTATION (returns `Boolean`). The `#FIELDS` placeholder and the `${fields}` string interpolation MUST NOT appear in any emitted operation.

#### Scenario: A query spreads the fragment and interpolates its definition

- **WHEN** the codegen emits `getQuery` for aggregate `IamUser`
- **THEN** the operation selection contains `...IamUserFields`
- **AND** the `gql` template interpolates `${iamUserFields}` so the fragment definition travels with the operation
- **AND** the operation contains no `#FIELDS` placeholder

#### Scenario: paginationQuery carries no fragment

- **WHEN** the codegen emits `paginationQuery`
- **THEN** the operation selects `total`, `rows`, `count` with no object subselection and no fragment spread

#### Scenario: insertMutation and additionalApi mutation carry no fragment

- **WHEN** the codegen emits `insertMutation` or an additionalApi mutation (both return a scalar)
- **THEN** neither spreads a fragment nor interpolates a fragment definition

### Requirement: Every emitted document is typed as a TypedDocumentNode

Each emitted operation const and the fragment const SHALL be annotated with `TypedDocumentNode<TResult, TVariables>`, so that consumers infer the operation's result and variables types from the document itself. The generator MUST import `TypedDocumentNode` from `@apollo/client/core` (which re-exports it from `@graphql-typed-document-node/core`, already in the dependency tree via Apollo Client v4 — no new runtime dependency) and MUST import the per-operation `<Operation>Query`/`<Operation>QueryVariables` and `<Operation>Mutation`/`<Operation>MutationVariables` types from the generated types module (`src/app/aurora.types.ts`). Because `TypedDocumentNode<R, V>` adds only optional phantom fields over `DocumentNode`, a `gql\`...\`` value is assignable to the annotated const with no cast.

The operation type names the generator imports MUST match the operation names it emits (deterministic: `<Bc><Op><Module(s)>` PascalCase + `Query`/`QueryVariables`/`Mutation`/`MutationVariables` suffix), so the annotation resolves against the `typescript-operations` output.

#### Scenario: A query const is annotated with its inferred document type

- **WHEN** the codegen emits `getQuery` for aggregate `IamUser` whose GraphQL operation is named `IamGetUsers`
- **THEN** the const is annotated `export const getQuery: TypedDocumentNode<IamGetUsersQuery, IamGetUsersQueryVariables> = gql\`...\``
- **AND** `TypedDocumentNode` is imported from `@apollo/client/core`
- **AND** `IamGetUsersQuery` / `IamGetUsersQueryVariables` are imported from the generated `aurora.types.ts`

#### Scenario: A mutation const gains a document type for the first time

- **WHEN** the codegen emits `createMutation` for an aggregate whose GraphQL mutation is named `IamCreateUser`
- **THEN** the const is annotated `TypedDocumentNode<IamCreateUserMutation, IamCreateUserMutationVariables>`

### Requirement: The consumer codegen config validates every document at build

The scaffolded `codegen.ts` SHALL configure a `documents` glob over the frontend's `*.graphql.ts` files and generate the per-operation result/variables types with the `@graphql-codegen/typescript-operations` plugin, so that every emitted operation is validated against the backend schema at build time. The schema types SHALL keep their own output, `aurora.types.ts`, generated by the `@graphql-codegen/typescript` plugin (same scalars, `useTypeImports`, `strictScalars`, naming). The operation types SHALL go to a second output, `aurora.operations.ts`, which imports the schema enum and input types from `aurora.types.ts` (`importSchemaTypesFrom`): `typescript-operations` 7 declares those types itself, so both plugins in one file declare each of them twice. `aurora.types.ts` SHALL end with `export type * from './aurora.operations';`, so every consumer keeps importing operation types from `aurora.types`. The validation MUST hook into the existing `graphql:types` step (already wired to the frontend `prebuild`/`prestart` scripts) — no CI change is required.

A document referencing a field the schema does not expose MUST fail the build (this is the primary purpose of the change). Operation names across all documents in the glob MUST be globally unique — two operations sharing a name corrupt `typescript-operations` output; the generator's `<Bc><Op><Module(s)>` naming guarantees uniqueness for generated modules, and hand-written documents are the consumer's responsibility to keep unique.

Because uniqueness of the GENERATED names is the generator's own guarantee, the pre-emission collision guard SHALL cover every operation name the module emits, not only the degenerate `moduleName`/`moduleNames` case. Generation SHALL abort — before any file is written, naming the offending `<bc>/<module>`, the colliding name and the remedy — when the name derived for an `additionalApi` (`PascalCase(boundedContext) + PascalCase(action) + PascalCase(segments…)`) equals (a) any of the module's standard operation names the run will actually emit (`<Bc>Paginate<Mods>`, `<Bc>Get<Mods>`, `<Bc>Find<Mod>ById`, `<Bc>Find<Mod>`, `<Bc>Create<Mod>`, `<Bc>Create<Mods>`, `<Bc>Update<Mod>ById`, `<Bc>Update<Mods>`, `<Bc>Delete<Mod>ById`, `<Bc>Delete<Mods>`) or (b) the name derived for another `additionalApi` of the SAME schema. The guard is deliberately narrower than the ten names in three ways, and every narrowing is pinned by tests: a standard operation listed in `excludedOperations` emits no document, so its name is filtered out of the comparison set and cannot collide; only an `additionalApi` whose `resolverType` is `query` or `mutation` is checked, because the document template emits no others; and an `additionalApi` whose `excludedLayers` lists `ui` is not checked, because the document template emits no document for it. The guard SHALL decide which additional APIs it checks through the same selection the document template uses, never through a second copy of the rule. Widening the guard past what the run emits would abort generation for a collision that cannot occur. Collisions ACROSS modules or against hand-written documents remain out of the guard's reach — the generator sees one schema per run — and stay covered by the build-time `graphql-codegen` validation above; the guard's job is to make the generator's own output self-consistent before it reaches that validation.

#### Scenario: codegen splits schema and operation types with a documents glob

- **WHEN** the scaffolded `codegen.ts` is generated
- **THEN** the output generating `aurora.types.ts` lists the `typescript` plugin and appends `export type * from './aurora.operations';`
- **AND** the output generating `aurora.operations.ts` lists the `typescript-operations` plugin with `importSchemaTypesFrom` pointing at `aurora.types.ts`
- **AND** a `documents` glob targeting the frontend `*.graphql.ts` files is configured

#### Scenario: A document with an invalid field fails the build

- **WHEN** an emitted or hand-written document selects a field the backend schema does not expose
- **THEN** running `graphql:types` (graphql-codegen) fails, and because it is a `prebuild`/`prestart` hook, the build fails before runtime

#### Scenario: An additionalApi colliding with a standard operation aborts generation

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser`
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts before writing any file
- **AND** the error names `iam/user`, the colliding name `IamCreateUser` and the remedy (rename the `additionalApi` path so its derived name differs)

#### Scenario: Two additionalApis of the same schema colliding abort generation

- **GIVEN** an aggregate declaring two `additionalApis` whose paths derive the same operation name
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts before writing any file, naming both declarations

#### Scenario: A non-colliding additionalApi generates normally

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamForgotPasswordUser`
- **WHEN** the frontend module codegen runs
- **THEN** the guard does not fire and the module is generated

#### Scenario: An additionalApi excluded from the ui layer is not checked

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser` and whose `excludedLayers` contains `ui`
- **WHEN** the frontend module codegen runs
- **THEN** the guard does not fire for that entry, because no frontend document is emitted for it

#### Scenario: An additionalApi excluded only from the graphql layer is still checked

- **GIVEN** an aggregate `iam/user` declaring an `additionalApi` whose derived name is `IamCreateUser` and whose `excludedLayers` is `[graphql]`
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts with the collision error, because the `ui` layer is not excluded and its document is emitted

### Requirement: Runtime field composition is removed (clean break)

The runtime GraphQL field-composition mechanism SHALL be removed entirely. The scaffold MUST NOT ship `parse-gql-fields.ts` nor re-export `parseGqlFields` from the `@aurora/modules/graphql` barrel. The four query fetchers (`queryFind`, `queryGet`, `queryFindById`, `queryPaginate`) MUST NOT accept a `fields?: string` parameter and MUST use the passed document as-is (no `parseGqlFields` call). The list-config/detail-config objects MUST NOT carry a `fields` field, and the `useGraphqlList`/`useGraphqlDetail`/`useAggregateShell` composables, the `useGraphqlPaginate`/`useGraphqlFindById` atoms, and the `GraphQLStatements` type MUST NOT reference `fields`. The query fetchers SHALL infer their result and variables types from the passed `TypedDocumentNode` rather than from a caller-supplied `<T>` — except `queryPaginate`, which SHALL retain an explicit caller-supplied `<T>` for the row-item type: `paginationQuery` carries no fragment (its `rows` field is a JSON scalar with no subselection), so nothing in the document can infer it (mirrors design.md D3 and briefing §4). The mutation fetchers SHALL be typed from the document instead of `Record<string, unknown>`.

#### Scenario: Query fetcher has no fields parameter and no parseGqlFields

- **WHEN** the scaffolded `queryGet` fetcher is generated
- **THEN** its signature has no `fields?: string` parameter
- **AND** it does not call `parseGqlFields`
- **AND** `parse-gql-fields.ts` is not present in the scaffold and is not re-exported by the `@aurora/modules/graphql` barrel

#### Scenario: Config objects and composables drop the fields field

- **WHEN** the scaffolded fetchers/composables and the generated `*.list-config.ts` / `*.detail-config.ts` are produced
- **THEN** neither `<MOD>_LIST_CONFIG` nor `<MOD>_DETAIL_CONFIG` contains a `fields` field
- **AND** `useGraphqlList`, `useGraphqlDetail`, `useGraphqlPaginate`, `useGraphqlFindById`, and `GraphQLStatements` contain no `fields` reference

### Requirement: Frontend emission respects `excludedOperations` end-to-end

The frontend codegen SHALL respect the schema's `excludedOperations` array across the FULL emission surface it reaches, not only the raw `<module>.graphql.ts` document — a mutation the backend does not implement (an operation excluded there, or simply absent from the schema) MUST NOT be referenced anywhere in the generated frontend, whether as a document, a config property, a route, or a UI affordance. This closes a gap the change's own validation surfaced: `<module>.graphql.ts` previously emitted `createMutation`/`insertMutation`/`updateByIdMutation`/`updateMutation`/`deleteByIdMutation`/`deleteMutation` unconditionally, regardless of `excludedOperations` — unlike the backend SDL template, which already gates every one of the six via `isAllowPath`/`isOperationExcluded`. Never validated before this change wired `documents` into `graphql-codegen` (its whole purpose).

The frontend gate SHALL read the `ui` layer of the operation (see `module-generation-cli`, "`excludedOperations` accepts a layer-qualified entry"). An operation is excluded from the frontend when it is listed as a plain string (every layer, `ui` included) or as a layer-qualified entry whose `layers` include `ui`. A qualified entry WITHOUT `ui` (for example `{ operation: create, layers: [api] }`, or `{ operation: paginate, layers: [graphql] }`) leaves the whole frontend surface of the operation emitted, even though the backend no longer implements the mutation or query: the frontend gate reads ONLY the `ui` layer, never `rest`, `graphql` or `api`, so the YAML declares `ui` explicitly, the generator does not infer, and the resulting missing field is visible at the consumer's build. Every gate listed below, the `<mod>/new` and `<mod>/edit/:id` route emission, and the "no inert dialog" / form-emission decision SHALL use this same `ui` reading.

The gate applies per verb, independently:

- `create` excluded ⇒ `<module>.graphql.ts` MUST NOT emit `createMutation` (nor its `<Op>Mutation`/`<Op>MutationVariables` type imports); `<MOD>_DETAIL_CONFIG` MUST NOT emit `mutationCreateObject`; the route code-writer MUST NOT emit `<mod>/new` (nor its i18n `<mod>/new/:id/:langId` variant); the list-component MUST NOT emit the "New" button, its `onNew()` handler (dialog mode), the `lucidePlus` icon import/registration, or (view mode) the `RouterLink` import, UNLESS something else on the page still needs them.
- `createBatch` excluded ⇒ no `insertMutation`.
- `updateById` excluded ⇒ no `updateByIdMutation`, no `mutationUpdateObject`, no `<mod>/edit/:id` route (nor its i18n variant), AND no row-edit UI affordance: the actions-cell MUST NOT emit the `lucidePencil` icon (import + `provideIcons` registration), the Edit button in the dropdown, the `onRequestEdit` input, or the `onEdit()` method; the list-component MUST NOT emit the `onRequestEdit` cell-wiring input, the dialog-mode async `onEdit()` (fetch-for-edit + open dialog in edit mode), or the view-mode `onEdit()` (navigate to the now-absent edit route) — symmetric to the `create` (New button) and `deleteById` (delete workflow) gates.
- `update` excluded ⇒ no `updateMutation`.
- `deleteById` excluded ⇒ no `deleteByIdMutation`, no `mutationDeleteObjectById` (this gate already existed for the list/detail/actions-cell UI prior to this change; this requirement extends it to the config layer, which previously still imported the now-absent mutation).
- `delete` excluded ⇒ no `deleteMutation`.
- `paginate`, `get`, `findById` and `find` excluded ⇒ `<module>.graphql.ts` MUST NOT emit the matching read document nor the generated type imports that document would use, so `graphql-codegen` never receives a document for a field the backend schema no longer declares. The four reads are gated exactly like the six mutations, by the same `ui` reading.

The gate also applies to everything the omitted affordances leave behind — an excluded operation MUST NOT leave dead scaffolding in the emitted component:

- **No dead `Router`.** In `view` mode the list-component's `Router` import and `private readonly router = inject(Router)` SHALL be emitted only when some emitted code path navigates. Its sole caller is the view-mode `onEdit()`, so `updateById` excluded ⇒ no `Router` import and no `router` injection (gating `Router` on `!isDialog` alone, as the template does today, emits an unused dependency).
- **No inert dialog.** In `detailMode: dialog` with BOTH `create` and `updateById` excluded there is no affordance left to open the dialog (`onNew()` and `onEdit()` are both gated away), so the list-component SHALL NOT emit the dialog block, its `dialogOpen`/`dialogMode`/`dialogInitial` state, `onDialogSave()`, or the embedded `<au-<mod>-form/>`; it SHALL consume `useGraphqlList` instead of `useAggregateShell`, and the module SHALL NOT emit the now-consumerless `*-form.component.ts`. The aggregate degrades to a read-only listing (plus delete, if `deleteById` is not excluded), which is exactly what its `excludedOperations` declare.

`useGraphqlList`/`useGraphqlDetail`'s config interfaces (`GraphqlListConfig`/`GraphqlDetailConfig`, both the scaffold and the consumer's live copy, kept in lockstep) SHALL make `mutationCreateObject`, `mutationUpdateObject`, and `mutationDeleteObjectById` optional; the composables SHALL only construct the underlying create/update/delete-by-id atom when the corresponding document is present, exposing `create`/`update`/`deleteById` as `undefined` otherwise. `useAggregateShell.save()` SHALL guard for a missing `detail.create`/`detail.update` and throw a descriptive error naming the excluded operation rather than crashing on a call to `undefined`; generated call sites that ALWAYS lie inside the corresponding gate (e.g. `this.shell.list.deleteById!(id)` inside a `!deleteByIdExcluded` block) MAY use a non-null assertion, since the codegen guarantees the document is present whenever that code path is reachable.

This requirement does NOT cover custom, bespoke-shaped `additionalApis` (declarative `path`/`resolverType` entries whose real backend argument/return shape differs from the generic CRUD pattern) — that is a separate, pre-existing CLI limitation (the additionalApi template always emits a `query`/`constraint` + `Update<Mod>ByIdInput` + full-fragment-return shape) tracked as follow-up work, not fixed by this change.

#### Scenario: create excluded — New button and /new route disappear

- **GIVEN** an aggregate's `excludedOperations` includes `create`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` does not export `createMutation`
- **AND** `<MOD>_DETAIL_CONFIG` does not have a `mutationCreateObject` property
- **AND** the bounded context's `<bc>.routes.ts` does not gain a `<mod>/new` route
- **AND** `<mod>-list.component.ts` does not render a "New" button

#### Scenario: updateById excluded — Edit route AND Edit UI affordance disappear, New route is untouched

- **GIVEN** an aggregate's `excludedOperations` includes `updateById` but NOT `create`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` does not export `updateByIdMutation`
- **AND** `<MOD>_DETAIL_CONFIG` does not have a `mutationUpdateObject` property
- **AND** the bounded context's routes file does not gain a `<mod>/edit/:id` route
- **AND** `<mod>-list-actions-cell.component.ts` does not render the Edit button, does not import `lucidePencil`, and does not declare `onRequestEdit`/`onEdit()`
- **AND** `<mod>-list.component.ts` does not wire `onRequestEdit` into the actions-cell and does not declare an `onEdit()` handler (neither the dialog-mode fetch-and-open-edit variant nor the view-mode navigate-to-edit-route variant)
- **AND** the `<mod>/new` route and the list-component's "New" button are still emitted

#### Scenario: view mode + updateById excluded — no Router import, no router injection

- **GIVEN** an aggregate with `front.detailMode: view` whose `excludedOperations` includes `updateById`
- **WHEN** the frontend module codegen runs
- **THEN** `<mod>-list.component.ts` does not import `Router` from `@angular/router`
- **AND** it does not declare `private readonly router = inject(Router)`

#### Scenario: view mode with updateById allowed still injects Router

- **GIVEN** an aggregate with `front.detailMode: view` whose `excludedOperations` does NOT include `updateById`
- **WHEN** the frontend module codegen runs
- **THEN** `<mod>-list.component.ts` imports `Router` and injects it, because `onEdit()` navigates to the edit route

#### Scenario: dialog mode + create and updateById both excluded — no dialog is emitted

- **GIVEN** an aggregate with `front.detailMode: dialog` whose `excludedOperations` includes both `create` and `updateById`
- **WHEN** the frontend module codegen runs
- **THEN** `<mod>-list.component.ts` contains no `<hlm-dialog>` block, no `dialogOpen`/`dialogMode`/`dialogInitial` signals and no `onDialogSave()`
- **AND** it consumes `useGraphqlList`, not `useAggregateShell`
- **AND** `<mod>-form.component.ts` is not emitted

#### Scenario: useAggregateShell.save() fails loudly when the excluded mutation is invoked anyway

- **GIVEN** `<MOD>_DETAIL_CONFIG` has no `mutationCreateObject` (create excluded)
- **WHEN** a caller invokes `shell.save(value, 'new')` regardless
- **THEN** the call rejects with a descriptive error naming the create operation as excluded
- **AND** no GraphQL mutation is attempted

#### Scenario: create excluded from api and ui — the frontend create surface disappears

- **GIVEN** an aggregate whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` does not export `createMutation`
- **AND** `<MOD>_DETAIL_CONFIG` does not have a `mutationCreateObject` property
- **AND** the bounded context's routes file does not gain a `<mod>/new` route nor its i18n `<mod>/new/:id/:langId` variant
- **AND** `<mod>-list.component.ts` does not render a "New" button nor emit `onNew()`

#### Scenario: create excluded only from api — the frontend is emitted as declared

- **GIVEN** an aggregate whose `excludedOperations` contains `{ operation: create, layers: [api] }`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` exports `createMutation`, the `<mod>/new` route is emitted and the list renders the "New" button

#### Scenario: a read excluded from every transport and the frontend emits no document

- **GIVEN** an aggregate whose `excludedOperations` contains `{ operation: paginate, layers: [rest, graphql, ui] }`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` emits no `paginate` document and none of its type imports
- **AND** the documents of the reads and mutations that are not excluded are still emitted

#### Scenario: a plain-string read exclusion emits no document

- **GIVEN** an aggregate whose `excludedOperations` contains the plain string `findById`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` emits no `findById` document nor its type imports

#### Scenario: a read excluded only from graphql keeps its frontend document

- **GIVEN** an aggregate whose `excludedOperations` contains `{ operation: get, layers: [graphql] }`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` still emits the `get` document, because the frontend gate reads only `ui`

#### Scenario: dialog mode with create and updateById both excluded from ui emits no dialog

- **GIVEN** an aggregate with `front.detailMode: dialog` whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }` and `updateById`
- **WHEN** the frontend module codegen runs
- **THEN** `<mod>-list.component.ts` contains no dialog block and consumes `useGraphqlList`
- **AND** `<mod>-form.component.ts` is not emitted

### Requirement: masked-on-read scalars (`secret` and `password`) are excluded from the aggregate fragment

The `<Aggregate>Fields` GraphQL fragment MUST NOT select any `secret`-typed or `password`-typed scalar, whether the property belongs directly to the fragment's aggregate or to a related aggregate reached through a nested relation sub-selection (many-to-many, many-to-one, or one-to-one nav block). Both types are masked to `undefined` on every read (`secret` by design, `password` by `BR-OAUTH-APPLICATION-001`'s hash-and-mask), so selecting either would either fail GraphQL validation or fetch a field that is guaranteed null; both are dropped from the selection entirely. The exclusion is a dedicated masked-read guard (`isMaskedReadProperty`: `secret` OR `password`) applied at the fragment's per-property emission point, independent of the existing `isAllowProperty` gate so that backend write inputs are unaffected. This requirement's `password` coverage is a scope extension approved by the user during implementation (design.md D10) — it broadens the fragment omission introduced for `secret` to the pre-existing `password` type, which shares the same read-side guarantee.

#### Scenario: own secret scalar not selected

- **WHEN** the fragment is emitted for an aggregate that declares a `secret` property
- **THEN** the emitted `fragment <Aggregate>Fields` SHALL NOT contain a selection for that field

#### Scenario: own password scalar not selected

- **WHEN** the fragment is emitted for an aggregate that declares a `password` property
- **THEN** the emitted `fragment <Aggregate>Fields` SHALL NOT contain a selection for that field

#### Scenario: related aggregate's secret not selected in nested block

- **WHEN** the fragment eager-selects a related aggregate that declares a `secret` property
- **THEN** the nested relation sub-selection SHALL NOT contain a selection for that related `secret` field

#### Scenario: related aggregate's password not selected in nested block

- **WHEN** the fragment eager-selects a related aggregate that declares a `password` property
- **THEN** the nested relation sub-selection SHALL NOT contain a selection for that related `password` field

#### Scenario: no read document requests a secret or password field

- **WHEN** any object-body read operation (`getQuery`, `findByIdQuery`, `findQuery`, and additionalApi queries) spreads `...<Aggregate>Fields`
- **THEN** none of those documents SHALL request a `secret`-typed or `password`-typed field, since the fragment they spread never selects either

### Requirement: The operation-name collision guard filters only fully excluded operations

The pre-emission collision guard between `additionalApis` names and the module's standard operation names SHALL remove a standard operation from its comparison set only when that operation is excluded from every layer it has. An operation excluded from some layers only keeps its name in the set. The guard is thereby never narrower than what the run emits — a name the frontend or the SDL still declares cannot slip past it — at the cost of aborting on a collision whose document a `ui`-excluded operation would not emit; the remedy stays renaming the `additionalApi` or excluding the operation fully.

#### Scenario: A partially excluded operation still collides

- **GIVEN** an aggregate whose `excludedOperations` contains `{ operation: create, layers: [api] }` and an `additionalApi` of `resolverType: mutation` whose derived name equals `<Bc>Create<Mod>`
- **WHEN** the frontend module codegen runs
- **THEN** generation aborts before any file is written, naming the `<bc>/<module>`, the colliding name and the remedy

#### Scenario: A fully excluded operation does not collide

- **GIVEN** the same aggregate with `create` listed as a plain string
- **WHEN** the frontend module codegen runs
- **THEN** the collision guard does not abort on `<Bc>Create<Mod>`

### Requirement: An additional-API document is emitted only when its `ui` layer is not excluded

The `<module>.graphql.ts` template SHALL emit the GraphQL document of an `additionalApis` entry (its `Query` or `Mutation` const, its `TypedDocumentNode` annotation and the operation types it imports) only when the entry's `excludedLayers` does not list `ui`. An entry excluded from `ui` SHALL contribute nothing to the file: no document, no type import, and no "additionalApis" section comment when it is the only entry of its kind. The other entries of the same module SHALL be emitted unchanged.

The `ui` layer is independent of `graphql`. The frontend SHALL NOT infer `ui` from `graphql`: an entry that lists `graphql` without `ui` keeps its document, which then points at an SDL field the backend no longer declares, and the consumer's `graphql:types` build step fails on it. That failure is the developer's declaration to fix, not a case the generator repairs.

A module whose `additionalApis` declare no `excludedLayers` SHALL generate a byte-identical `<module>.graphql.ts`.

#### Scenario: A REST-only additional API emits no frontend document

- **GIVEN** a module whose `additionalApis` contains a `mutation` entry `iam/user/forgot-password` with `excludedLayers: [graphql, ui]`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` declares no `iamForgotPasswordUserMutation` const and imports no `IamForgotPasswordUserMutation` or `IamForgotPasswordUserMutationVariables` type

#### Scenario: Only the excluded entry disappears

- **GIVEN** a module with two `query` additional APIs, one with `excludedLayers: [ui]` and one with no `excludedLayers`
- **WHEN** the frontend module codegen runs
- **THEN** only the document of the entry without `excludedLayers` is emitted, under the "Queries additionalApis" comment

#### Scenario: Excluding graphql alone keeps the frontend document

- **GIVEN** a module whose additional API declares `excludedLayers: [graphql]`
- **WHEN** the frontend module codegen runs
- **THEN** its frontend document is still emitted, exactly as declared
- **AND** no warning or error is raised about the combination

#### Scenario: No excludedLayers, no change

- **GIVEN** a module whose `additionalApis` declare no `excludedLayers`
- **WHEN** the frontend module codegen runs
- **THEN** `<module>.graphql.ts` is byte-identical to the output of the generator before this change
