# Design: generator-array-element-non-null

## Context

The backend codegen produces the GraphQL SDL for each aggregate from
`*.aurora.yaml` via the `.eta` template
`src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`.
For a field's scalar/array/scalar-relation type, the template interpolates
`it.mappers.getGraphqlTypeProperty(prop, it.config)` and then appends the
list-level non-null marker with `<%= !prop.nullable ? '!' : '' %>`.

`getGraphqlTypeProperty` is an alias of `getGraphqlType`
(`property-mappers.ts:592 → export const getGraphqlTypeProperty = getGraphqlType`).
Its array branch (`property-mappers.ts:212`) is:

```ts
if (property.type === 'array' && property.arrayOptions) {
  return `[${GRAPHQL_TYPES[property.arrayOptions.type]}]`;
}
```

So a `type: array` field with `arrayOptions.type: id` emits `[ID]` — a list with
**nullable elements**. The list-level nullability is applied SEPARATELY by the
template's `<%= !prop.nullable ? '!' : '' %>`. The two are orthogonal:

| field `nullable` | element | today  | wanted |
| ---------------- | ------- | ------ | ------ |
| `true`           | n/a     | `[ID]` | `[ID!]`  |
| `false`          | n/a     | `[ID]!`| `[ID!]!` |

Today the element is always nullable; the change makes the element always
non-null, leaving the list-level marker exactly where it is.

**Why the element nullability matters downstream.** `graphql-codegen` in the
frontend maps SDL nullability one-to-one to TypeScript optionality:

- `[ID]`  → `Maybe<Array<Maybe<ID>>>` → `(string | null)[]`
- `[ID!]` → `Maybe<Array<ID>>`        → `string[]`

The generated form template declares array models as `string[]`. With `[ID]`,
`(string | null)[]` is not assignable to `string[]` (TS2345). With `[ID!]` the
element-level `null` disappears and the model type-checks. The list stays
`Maybe<...>` — the field's `nullable` flag still controls whether the whole list
can be absent.

**Two emission paths produce array SDL.** Scalar arrays flow through
`getGraphqlType` (the alias). Many-to-many `...Ids` fields do NOT — they are
hardcoded `[ID]` directly in the template, on three lines (the aggregate type,
the Create input, and the Update inputs). Both paths emit nullable elements and
both must be fixed.

## Goals / Non-Goals

**Goals:**

- Every generated array SDL type emits non-null ELEMENTS: `[X!]` for scalar
  arrays (any `arrayOptions.type`) and `[ID!]` for m2m `...Ids` fields.
- The list-level non-null marker stays driven by the field's `nullable` flag and
  unchanged.
- The `getGraphqlCreateType` / `getGraphqlUpdateType` array branches stay
  consistent with `getGraphqlType` so a future caller does not reintroduce the
  defect.
- No change to relationship list types or to non-array fields.

**Non-Goals:**

- A per-field `arrayOptions.elementNullable` escape hatch (D2 — deferred, YAGNI).
- List-level nullability semantics (already correct via the template marker).
- Relationship types: one-to-many `[Aggregate]` and many-to-one `Aggregate`
  (denormalized read projections of object relations, not scalar arrays).
- Editing `GRAPHQL_TYPES.manyToMany` (D3 — not reached by the SDL template).
- Backend regeneration beyond the `scope` module (rollout, not this change).

## Decisions

### D1 — Add the element `!` INSIDE the brackets; never touch the list-level `!`

The element non-null marker goes immediately inside the closing bracket:
`[X]` → `[X!]`. The list-level marker is a SEPARATE mechanism — the template's
trailing `<%= !prop.nullable ? '!' : '' %>` — and is left untouched. The two
compose cleanly: a non-null list of non-null elements renders `[X!]!`, a
nullable list of non-null elements renders `[X!]`. Conflating them (e.g. making
the element marker depend on `prop.nullable`) would couple two independent
concerns and reintroduce element nulls for nullable lists — the exact bug.

### D2 — Element non-null is UNCONDITIONAL for every `arrayOptions.type`

No `arrayOptions.elementNullable` knob is added. A `null` element inside an array
of IDs, enums, or scalar values has no business meaning in this domain; there is
no current schema that wants one. Adding a knob now is speculative generality
(YAGNI) and widens the schema surface for zero benefit. If a real
nullable-element case ever appears, adding the option later is non-breaking:
default it to non-null (preserving today's emitted `[X!]`) and let an opt-in flip
to `[X]`. The change is reversible and additive, so deferring it is safe.

### D3 — The m2m fix is a TEMPLATE edit, not a `GRAPHQL_TYPES.manyToMany` edit

`config.ts:154` defines `manyToMany: '[ID]'` in `GRAPHQL_TYPES`. That entry is
returned by the m2m branch of `getGraphqlCreateType` / `getGraphqlUpdateType` —
but the GraphQL SDL template does NOT route m2m fields through those mappers; it
hardcodes `<singular>Ids: [ID]` inline (three occurrences). So editing the config
entry would not change any emitted SDL — it would be a no-op on output and a
misleading "fix". The m2m hardening is therefore the three hardcoded template
lines `[ID]` → `[ID!]`. The config entry is left as-is to avoid a no-op edit; if
the mappers' m2m branch is ever wired into the SDL template, that future change
owns updating the config entry then.

### D4 — Relationship branches are explicitly out of scope

`getGraphqlType` has three relationship branches BEFORE the array branch:
one-to-many / many-to-many return `[Aggregate]`, many-to-one / one-to-one return
a bare `Aggregate`. These are denormalized object-relation projections, not
scalar arrays, and have existing passing tests
(`property-mappers.test.ts`: `expect(getGraphqlType(prop)).to.equal('[Item]')`
for one-to-many, `'Category'` for many-to-one). The edit touches ONLY the
`property.type === 'array'` branch; the relationship branches and their
assertions are untouched.

### D5 — Test-level TDD with the established `render()` + unit patterns

The CLI has no snapshot/golden mechanism; verification is string assertions over
`render(templatePath, templateData)` (Mocha + Chai, `pnpm test`). The new test
lives at `test/codegen/backend/array-element-non-null-graphql.test.ts` and
renders the real GraphQL SDL `.eta`, asserting `expect(out).to.include('[ID!]')`
(and the absence of the bare `[ID]` for the array/m2m fields) in the aggregate
type, the Create input, and the Update input. Pattern precedent:
`test/codegen/frontend/scalar-array-options-input.test.ts` (render + fixture
load + `expect(out).to.include(...)`). A lighter unit assertion may additionally
guard the mapper directly
(`expect(getGraphqlType(arrayProp)).to.equal('[ID!]')`), mirroring the existing
`getGraphqlType` describe block in `property-mappers.test.ts`. The render-level
test is the load-bearing one: it proves the actual SDL the frontend consumes.

## Exact edits

### Generator code — `src/generator/domain/property-mappers.ts`

Three identical array branches, one token each:

| Function               | Line | Before                                       | After                                         |
| ---------------------- | ---- | -------------------------------------------- | --------------------------------------------- |
| `getGraphqlType`       | 212  | `return \`[${GRAPHQL_TYPES[...type]}]\``      | `return \`[${GRAPHQL_TYPES[...type]}!]\``      |
| `getGraphqlCreateType` | 239  | same                                         | same                                          |
| `getGraphqlUpdateType` | 266  | same                                         | same                                          |

(`getGraphqlTypeProperty` is the alias of `getGraphqlType`, so it inherits the
fix automatically — no separate edit.)

### Template — `…/graphql/__bounded_context_name__-__module_name__.graphql.eta`

The m2m `...Ids` field in the **aggregate type** block uses `GraphQLString` as
the scalar token (not `ID`), and the element-level `!` was incorrectly coupled to
the `prop.nullable` flag. The three m2m lines are fixed as follows:

| Block              | Before                                                                                              | After                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Aggregate type     | `<singular>Ids: [GraphQLString<%= !prop.nullable ? '!' : '' %>]<%= !prop.nullable ? '!' : '' %>`   | `<singular>Ids: [GraphQLString!]<%= !prop.nullable ? '!' : '' %>`                                 |
| Create input       | `<singular>Ids: [ID]<%= !prop.nullable ? '!' : '' %>`                                              | `<singular>Ids: [ID!]<%= !prop.nullable ? '!' : '' %>`                                             |
| Update inputs (×2) | `<singular>Ids: [ID]`                                                                               | `<singular>Ids: [ID!]`                                                                             |

The aggregate type used `GraphQLString` (not `ID`) as the scalar token — this is
a read-type denormalization (the IDs are stored as a JSON array of strings, not
UUIDs with ID semantics). The input blocks (`Create`, `UpdateById`, `Update` bulk)
correctly used `ID` and are kept as-is after the element `!` is added.

After this fix, every `...Ids` position (aggregate read-type + all three inputs)
emits a non-null element. The "every many-to-many `...Ids` field" guarantee from
the spec is now fully satisfied.

(The scalar-array SDL lines in the same template already route through
`it.mappers.getGraphqlTypeProperty(...)`, so they are fixed by the mapper edit —
no template change for scalar arrays.)

## Verification strategy

1. **Render-level test** (load-bearing) — new
   `test/codegen/backend/array-element-non-null-graphql.test.ts`. Render the
   GraphQL SDL `.eta` for a fixture schema containing (a) a scalar array
   `arrayOptions.type: id`, (b) a scalar array of `enum` or `varchar`, and (c) a
   many-to-many relationship. Assert that the aggregate type, the Create input,
   AND the Update input each emit `[…!]` for those fields and contain no bare
   `[ID]` / `[X]` element for them. A reusable existing fixture (`o-auth/scope`,
   which already carries `scopeOptions: array` + a relation) or a minimal inline
   schema may back it — follow `scalar-array-options-input.test.ts` for the load
   helper.
2. **Unit guard** (optional, cheap) — extend the `getGraphqlType` describe block
   in `property-mappers.test.ts` with an array assertion
   (`equal('[ID!]')`), confirming the mapper itself. Keep the existing
   one-to-many `[Item]` / many-to-one `Category` assertions untouched (proof the
   relationship branches did not regress).
3. **Full suite** — `pnpm test` (Mocha over `test/**/*.test.ts` + `pnpm lint`
   via `posttest`). Run the single new test in isolation first with
   `pnpm exec mocha --forbid-only "test/codegen/backend/array-element-non-null-graphql.test.ts"`.
4. **Build** — `pnpm build` (`dist/` must reflect template + generator changes
   before any scratch generation, since the dev runner resolves from `dist/`).

The test subject is always the generator OUTPUT or the mapper — never a
hand-written spec for a generated consumer file (framework-mode testing gate).

## Risks / Trade-offs

- **Touching the relationship branch by accident.** Editing the array branch is
  one token; a careless edit could hit the one-to-many `[Aggregate]` branch.
  Mitigation: the existing `property-mappers.test.ts` one-to-many / many-to-one
  assertions stay and would fail red if the relationship branches moved.
- **Half-fix across emission paths.** Fixing the mapper but not the hardcoded
  m2m lines (or vice-versa) would leave `...Ids: [ID]` nullable-element. The
  render-level test asserts BOTH scalar-array and m2m fields, so a partial fix
  fails red.
- **List-vs-element confusion.** Accidentally moving the list marker inside the
  bracket (e.g. `[ID!]` for a non-null list instead of `[ID!]!`) would change
  list nullability. Mitigation: the element `!` goes strictly inside the
  bracket and the trailing `<%= !prop.nullable ? '!' : '' %>` is left verbatim;
  the test checks both a nullable and (where the fixture allows) a non-null list
  field to confirm composition.
- **Stale snapshots.** None exist (no golden corpus), so no stale-snapshot risk.
- **Consumer drift.** Modules generated under the old mapper emit `[X]`; they
  reconcile via `.origin` on their next regen. Only `scope` is regenerated this
  cycle; other BCs harden when next regenerated. Until then their SDL keeps the
  old nullable-element shape — non-breaking, just not-yet-hardened.

## Migration Plan

1. Red test (render-level array + m2m SDL assertions) →
2. Generator edit (3 mapper array branches) + template edit (3 m2m lines) to
   green →
3. `pnpm build` so `dist/` reflects the changes →
4. Full `pnpm test` green (zero regression in existing codegen + mapper suites) →
5. Rollout (separate, in `aurora-catalyst`, NOT this change): regenerate ONLY
   the `scope` module with the local CLI + `pnpm codegen` to materialize
   `[ID!]` → `string[]` and clear the TS2345; other BCs harden on their next
   natural regen.

Rollback: revert the mapper and template edits. Emitted consumer SDL that was
already regenerated under the new mapper would need its own regen to revert, but
within this change cycle nothing is regenerated, so rollback is a clean revert.

## Open Questions

(none — the two emission paths, the list-vs-element separation, and the
relationship-branch exclusion were all confirmed by reading the actual mapper
source, the GraphQL `.eta`, and the existing `property-mappers.test.ts`.)
