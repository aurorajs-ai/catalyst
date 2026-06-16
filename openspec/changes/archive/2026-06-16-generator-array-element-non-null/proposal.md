# Proposal: generator-array-element-non-null

## Why

The backend codegen maps an Aurora `type: array` field to the GraphQL SDL list
type `[X]` — a list whose ELEMENTS are nullable. The element type should be
non-null: `[X!]`. A `null` inside an array of IDs, enums, or scalar values has
no business meaning; the nullability that DOES matter is the nullability of the
whole list, which is governed separately by the field's `nullable` flag.

This mismatch surfaces as a concrete type error in the frontend. Chain of the
bug:

1. `o-auth/scope.aurora.yaml` declares `roleIds` as `type: array` (element
   `type: id`) with `nullable: true`.
2. The generator emits the SDL field `roleIds: [ID]` (nullable list, **nullable
   elements**).
3. `graphql-codegen` in the frontend turns `[ID]` into
   `Maybe<Array<Maybe<ID>>>` = `(string | null)[]`.
4. The generated form template declares the form model as `roleIds: string[]`.
5. `(string | null)[]` is not assignable to `string[]` → **TS2345** at build.

With `[ID!]`, `graphql-codegen` produces `Maybe<Array<ID>>` → at the array level
`string[]`, the element-level `null` disappears, and the form model assignment
type-checks. The list stays nullable (`Maybe<...>`), exactly as the field's
`nullable: true` intends.

The same `[X]` pattern is emitted for every scalar-array field regardless of
element type (`id`, `enum`, `varchar`, `jsonb`), and for the many-to-many
`...Ids` relationship fields, which are hardcoded as `[ID]` in the GraphQL
template. All of them carry the same latent element-nullability defect.

## What Changes

Emit `[X!]` (non-null ELEMENTS) for every array SDL type the generator
produces. The list-level `!` — driven by the field's `nullable` flag and already
appended by the `.eta` template as `<%= !prop.nullable ? '!' : '' %>` — is **not
touched**. Only the INTERNAL element `!` is added.

Two emission sources cover all array SDL output:

- **`getGraphqlType` array branch** (`src/generator/domain/property-mappers.ts`):
  change `[${GRAPHQL_TYPES[arrayOptions.type]}]` to
  `[${GRAPHQL_TYPES[arrayOptions.type]}!]`. This is the function the GraphQL SDL
  template actually calls (via the `getGraphqlTypeProperty` alias) for the
  aggregate type, the Create input, and both Update inputs. Fixing this one
  branch hardens scalar-array elements across all SDL blocks.
- **The two sibling mappers `getGraphqlCreateType` and `getGraphqlUpdateType`**
  carry the identical `[${GRAPHQL_TYPES[arrayOptions.type]}]` array branch.
  Although the current GraphQL SDL template does not route array fields through
  them, they are public mappers in the same file with the same intent; leaving
  them at `[X]` would be a drift trap for the next caller. Fix all three in
  lockstep.
- **Many-to-many `...Ids` SDL fields** are hardcoded as `[ID]` directly in the
  GraphQL template
  (`@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`,
  three occurrences: the aggregate type, the Create input, and the two Update
  inputs). Change each hardcoded `[ID]` to `[ID!]`, preserving the surrounding
  list-level `<%= !prop.nullable ? '!' : '' %>` where present.

The element is non-null **unconditionally** for every `arrayOptions.type`. No
`arrayOptions.elementNullable` escape knob is introduced (see design D2).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `backend-module-generator`: adds the array-element-nullability requirement to
  the GraphQL SDL emission contract of generated backend modules.

## Impact

- **Generator code (1 file)** — `src/generator/domain/property-mappers.ts`: the
  array branch of `getGraphqlType`, `getGraphqlCreateType`, and
  `getGraphqlUpdateType` (3 one-token edits, `[X]` → `[X!]`).
- **Template (1 file)** —
  `src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`:
  the three hardcoded m2m `...Ids: [ID]` lines → `[ID!]`.
- **Tests** — a new render-level test under `test/codegen/backend/` asserting the
  emitted GraphQL SDL for array fields (aggregate type + Create input + Update
  input) for `arrayOptions.type: id` and at least one of `enum` / `varchar`,
  plus the m2m `...Ids` field. Existing `getGraphqlType` unit assertions in
  `test/generator/domain/property-mappers.test.ts` (one-to-many `[Item]`,
  many-to-one `Category`) are NOT affected — the relationship branches are out of
  scope; only the `type === 'array'` branch changes.
- **Consumer effect (rollout, NOT part of this change)**: after the CLI fix, the
  monorepo `aurora-catalyst` must regenerate the affected module with the local
  CLI (`node bin/run.js generate …`) and run `pnpm codegen` in the frontend to
  materialize `[ID!]` → `string[]`. In THIS cycle only the `scope` module is
  regenerated (user decision: minimal working-tree perturbation). The remaining
  bounded contexts harden naturally the next time each is regenerated.

## Non-goals / Out of scope

- **A per-field `arrayOptions.elementNullable` knob.** Nobody needs nullable
  array elements today (YAGNI). Adding the option later is non-breaking if a real
  case ever appears. See design D2.
- **List-level nullability.** Already correct: the list's `!` is driven by the
  field's `nullable` flag via the template's
  `<%= !prop.nullable ? '!' : '' %>`. This change does not alter it.
- **Relationship list types** (one-to-many / many-to-one). `getGraphqlType`
  returns `[Aggregate]` for one-to-many and a bare `Aggregate` for many-to-one;
  those are denormalized read projections of object relations, not scalar arrays.
  They keep their current shape and their existing tests.
- **The `GRAPHQL_TYPES.manyToMany: '[ID]'` config entry.** It is not reached by
  the SDL template (the m2m `...Ids` line is hardcoded), so editing it would not
  change emitted output. The m2m fix is the template edit, not the config entry.
  Leaving the config entry as-is avoids a no-op edit; it is noted in design D3.
- **Backend regeneration of all BCs.** Only `scope` is regenerated this cycle
  (rollout note above); other modules are not regenerated as part of this change.
