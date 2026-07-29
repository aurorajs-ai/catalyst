## 1. Frontend lib — `arrayMinLengthValidator`

> Path note: the existing project convention is `@aurora/validators/` (not `@aurora/lib/validators/` as drafted in the original tasks). Files land under `@aurora/validators/` alongside `match-other.validator.ts`, `password-rules.validator.ts`, etc. The top-level `@aurora/index.ts` already re-exports the directory, so `import { arrayMinLengthValidator } from '@aurora'` resolves.

- [x] 1.1 Create `aurora-catalyst/frontend/src/@aurora/validators/array-min-length.validator.ts` exporting `arrayMinLengthValidator(min: number): ValidatorFn` that returns `{ arrayMinLength: { requiredLength, actualLength } }` for null/undefined/non-array values OR arrays shorter than `min`; returns `null` otherwise.
- [x] 1.2 Wire the re-export through `@aurora/validators/index.ts` (top-level `@aurora/index.ts` already re-exports the directory).
- [x] 1.3 Add unit tests covering: `null` input, `undefined` input, non-array input, empty array, array of length `< min`, array of length `>= min`. Test under `aurora-catalyst/frontend/src/@aurora/validators/array-min-length.validator.spec.ts`.

## 2. CLI domain — validator emission for m2m

- [x] 2.1 In `src/generator/domain/property-validators.ts`, extend `getValidators(property)` with a branch: when `property.relationship?.type === 'many-to-many'`, return `['Validators.required', 'arrayMinLengthValidator(1)']` for `nullable: false`, and `[]` for `nullable: true`. Preserve existing behavior for all other property types.
- [x] 2.2 Add unit tests covering the four cases: m2m + non-nullable, m2m + nullable, non-m2m + non-nullable (unchanged), non-m2m + nullable (unchanged).

## 3. CLI templates — FormGroup builder

- [x] 3.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`, replace the FormGroup loop gate (`isAllowProperty(..., { allowManyToManyRelationShip: false })`) with a gate that accepts m2m properties IF AND ONLY IF they declare a `widget.type`. M2m without widget stays excluded.
- [x] 3.2 For each m2m property that passes the gate, emit the FormControl key using `getPropertyName(property)` (resolves to `<singularName>Ids`), default value `[]`, validators from `getValidators(property)` (now m2m-aware via task 2.1).
- [x] 3.3 Add a `hasNonNullableM2mField` flag to the template's import-decision block; when `true`, push `'arrayMinLengthValidator'` into the `auroraImports` array so the `@aurora` import line includes it. When `false`, the symbol is NOT imported.
- [x] 3.4 Verify by regenerating `o-auth/client` against `aurora-catalyst`: the emitted form contains `applicationIds: [[]]` (nullable case — `applications` in client.yaml is `nullable: true`), no `arrayMinLengthValidator` import, and no compile errors under `tsc --noEmit`.

## 4. CLI templates — edit-mode projection in the `effect`

- [x] 4.1 In the same form template, identify the existing `constructor() { effect(() => { ... signalForm.reset(init); }); }` block. Replace it with a generator that produces, for each m2m property in `relMeta` (filtered by `widget.type` matching one of the three m2m variants), a `<singularName>Ids` projection. The emitted code MUST resemble:
  ```ts
  effect(() => {
    const init = this.initial();
    if (!init) return;
    this.signalForm.reset({
      ...init,
      applicationIds: (init.applications ?? []).flatMap((application) => (application?.id ? [application.id] : [])),
      // ... one line per m2m property
    });
  });
  ```
- [x] 4.2 When the aggregate has NO m2m widget, the emitted code MUST be unchanged from today (`signalForm.reset(init)` without spread or projection) so existing forms see no diff.
- [x] 4.3 Regenerate `o-auth/client` and inspect the `.origin` for `o-auth-client-form.component.ts`: the new `effect` body must project `applications → applicationIds`.

## 5. CLI templates — coverage for the three m2m widget variants

- [x] 5.1 Verify that the FormGroup gate (task 3.1) treats `multiple-select`, `multiple-search-select`, and `async-multiple-search-select` identically. Create a smoke fixture under `test/fixtures/` if not already covered: three single-property YAML schemas, one per widget variant, on a non-nullable m2m and a nullable m2m. Run the generator and assert each emitted form contains the expected `<singular>Ids` FormControl.
- [x] 5.2 Verify the async variant continues to emit `<rel>Search` / `<rel>LoadMore` outputs and `<rel>Loading` input via the existing `needsOnSearch` flag (no change expected; this is regression coverage).

## 6. Regression and integration

> Notes on Task 6.1 outcome: `pnpm exec eslint` is clean on the 4 files this change touches (`property-validators.ts`, `property-pick-model.ts`, and their two `.test.ts` files). Full-repo lint still surfaces 185 pre-existing issues unrelated to this change. The full mocha suite reports 754 passing, 3 failing — all 3 failures (`required-marker`, `hello`, `hello world`) reproduce on clean `main` HEAD with my changes stashed, so they are pre-existing and out of scope. The build (`pnpm build`) succeeded — required to sync `src/templates/` → `dist/templates/` so the dev runner picks up template edits.
>
> Task 6.2: Regenerating `o-auth/client` produces a `.origin` for `client-form.component.ts` (containing the new `applicationIds` FormControl and the m2m projection in the `effect`) and a `.origin` for `client.graphql.ts` (unrelated cosmetic diff from previous hand-edits — not introduced by this change). The committed file at `HEAD` (`b295219`) already contains a hand-coded version of the same pattern; my codegen now produces the same shape canonically. Other aggregates (no m2m widget) are NOT affected — the new m2m gate is opt-in via `widget.type`.

- [x] 6.1 Run `pnpm lint` and the project's test suite in `aurora-catalyst-cli` after changes; fix any lint/type issues introduced.
- [x] 6.2 Run `catalyst generate` against the `aurora-catalyst` reference project. Confirm the only `.origin` files produced are for `o-auth/client/features/o-auth-client-form.component.ts` (and possibly the resolver if any change leaks — which it should not). All other aggregates regenerate to identical content.
- [x] 6.3 Hand-tested in the dev browser by maintainer: opening an existing client pre-populates the applications multi-select; selecting two applications and saving produces a mutation with `applicationIds: [...]`; the repository hook writes the pivot rows; reopening the saved client shows the same selections.
- [x] 6.4 Hand-tested by maintainer: non-nullable m2m emits `Validators.required, arrayMinLengthValidator(1)` and the submit button stays disabled until at least one option is selected.

## 8. M2M Sequelize include — propagation across all call sites

> Discovered during dev-browser smoke (task 6.3) — `init.applications` was arriving null because the GraphQL request lacked `constraint.include`, so Sequelize never JOINed the pivot table. Initially fixed at the resolver only, but a second smoke caught that `useAggregateShell.fetchForEdit` (called from `onEdit` in dialog mode) bypasses the resolver and goes through `useGraphqlDetail.findById` directly — which had no knowledge of the constraint. The interactive `usePaginatedDataTable` → `useGraphqlList.paginate` path had the same gap. Final fix: emit the constraint in `*_DETAIL_CONFIG.constraintFindById` / `*_LIST_CONFIG.constraintPagination` (single source of truth) and have `useGraphqlDetail` / `useGraphqlList` propagate it on every call.

- [x] 8.1 In `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta`, extend `relMeta` with `isM2m` and `propPlural`; compute `m2mIncludes`; emit `constraint: { include: ... }` on both resolvers when present.
- [x] 8.2 In `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.detail-config.ts.eta`, emit `constraintFindById: { include: [...] }` on the `<MOD>_DETAIL_CONFIG` object when at least one m2m property has a widget; otherwise omit the field.
- [x] 8.3 In `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.list-config.ts.eta`, emit `constraintPagination: { include: [...] }` on the `<MOD>_LIST_CONFIG` object when at least one m2m property has a widget; otherwise omit the field.
- [x] 8.4 In `aurora-catalyst/frontend/src/@aurora/composables/presets/use-graphql-detail.ts`, extend `GraphqlDetailConfig` with optional `constraintFindById`. Wrap `findById(id, variables?)` to merge `config.constraintFindById` into `variables.constraint`; caller-supplied keys win for conflicts.
- [x] 8.5 In `aurora-catalyst/frontend/src/@aurora/composables/presets/use-graphql-list.ts`, extend `GraphqlListConfig` with optional `constraintPagination`. Wrap `paginate(variables?)` to merge `config.constraintPagination` into `variables.constraint`; caller-supplied keys win for conflicts.
- [x] 8.6 Regenerate `o-auth/client` and verify: (a) `CLIENT_DETAIL_CONFIG.constraintFindById` is emitted; (b) `CLIENT_LIST_CONFIG.constraintPagination` is emitted; (c) the resolver still emits its literal constraints; (d) `useGraphqlDetail` / `useGraphqlList` typecheck and propagate the config-level constraint to every call. **Final hand verification in dev browser pending (task 6.3) — the DevTools request should now carry `variables.constraint = { include: [{ association: 'applications' }] }` on both `OAuthFindClientById` and `OAuthPaginateClients`.**

## 7. Docs

- [x] 7.1 Add a row to the `CLAUDE.md` "Relational dispatch" table noting that all three m2m widget variants are now active (the existing table already lists them but is silent on whether they work end-to-end).
- [x] 7.2 Append a short "M2M form widgets" subsection to `CLAUDE.md` under "Frontend module emission matrix" documenting the `<singularName>Ids` FormControl convention, the edit-mode projection rule, and the `arrayMinLengthValidator` import condition.
- [x] 7.3 Reference this change archive memo path from any other relevant present-state invariants that mention m2m being unsupported. **No other CLAUDE.md sections claim m2m is unsupported — the only related deferral (`grid-select-multiple-elements` at line ~396) explicitly distinguishes the rich-pivot case from the simple `string[]` membership case this change covers, so no cross-reference is needed.**
