## MODIFIED Requirements

### Requirement: Frontend emission respects `excludedOperations` end-to-end

The frontend codegen SHALL respect the schema's `excludedOperations` array across the FULL emission surface it reaches, not only the raw `<module>.graphql.ts` document — a mutation the backend does not implement (an operation excluded there, or simply absent from the schema) MUST NOT be referenced anywhere in the generated frontend, whether as a document, a config property, a route, or a UI affordance. This closes a gap the change's own validation surfaced: `<module>.graphql.ts` previously emitted `createMutation`/`insertMutation`/`updateByIdMutation`/`updateMutation`/`deleteByIdMutation`/`deleteMutation` unconditionally, regardless of `excludedOperations` — unlike the backend SDL template, which already gates every one of the six via `isAllowPath`/`isOperationExcluded`. Never validated before this change wired `documents` into `graphql-codegen` (its whole purpose).

The frontend gate SHALL read the `ui` layer of the operation (see `module-generation-cli`, "`excludedOperations` accepts a layer-qualified entry"). An operation is excluded from the frontend when it is listed as a plain string (every layer, `ui` included) or as a layer-qualified entry whose `layers` include `ui`. A qualified entry WITHOUT `ui` (for example `{ operation: create, layers: [api] }`) leaves the whole frontend surface of the operation emitted, even though the backend no longer implements the mutation: the YAML declares, the generator does not infer, and the resulting missing mutation is visible at the consumer's build. Every gate listed below, the `<mod>/new` and `<mod>/edit/:id` route emission, and the "no inert dialog" / form-emission decision SHALL use this same `ui` reading.

The gate applies per verb, independently:

- `create` excluded ⇒ `<module>.graphql.ts` MUST NOT emit `createMutation` (nor its `<Op>Mutation`/`<Op>MutationVariables` type imports); `<MOD>_DETAIL_CONFIG` MUST NOT emit `mutationCreateObject`; the route code-writer MUST NOT emit `<mod>/new` (nor its i18n `<mod>/new/:id/:langId` variant); the list-component MUST NOT emit the "New" button, its `onNew()` handler (dialog mode), the `lucidePlus` icon import/registration, or (view mode) the `RouterLink` import, UNLESS something else on the page still needs them.
- `createBatch` excluded ⇒ no `insertMutation`.
- `updateById` excluded ⇒ no `updateByIdMutation`, no `mutationUpdateObject`, no `<mod>/edit/:id` route (nor its i18n variant), AND no row-edit UI affordance: the actions-cell MUST NOT emit the `lucidePencil` icon (import + `provideIcons` registration), the Edit button in the dropdown, the `onRequestEdit` input, or the `onEdit()` method; the list-component MUST NOT emit the `onRequestEdit` cell-wiring input, the dialog-mode async `onEdit()` (fetch-for-edit + open dialog in edit mode), or the view-mode `onEdit()` (navigate to the now-absent edit route) — symmetric to the `create` (New button) and `deleteById` (delete workflow) gates.
- `update` excluded ⇒ no `updateMutation`.
- `deleteById` excluded ⇒ no `deleteByIdMutation`, no `mutationDeleteObjectById` (this gate already existed for the list/detail/actions-cell UI prior to this change; this requirement extends it to the config layer, which previously still imported the now-absent mutation).
- `delete` excluded ⇒ no `deleteMutation`.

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

#### Scenario: dialog mode with create and updateById both excluded from ui emits no dialog

- **GIVEN** an aggregate with `front.detailMode: dialog` whose `excludedOperations` contains `{ operation: create, layers: [api, ui] }` and `updateById`
- **WHEN** the frontend module codegen runs
- **THEN** `<mod>-list.component.ts` contains no dialog block and consumes `useGraphqlList`
- **AND** `<mod>-form.component.ts` is not emitted


## ADDED Requirements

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
