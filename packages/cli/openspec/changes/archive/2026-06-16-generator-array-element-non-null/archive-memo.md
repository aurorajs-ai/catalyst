# Archive memo: generator-array-element-non-null

Transient consumer-facing notes for this change (regen effects, rollout hints).

## What changed

GraphQL SDL emission for array-typed fields now marks the **element** as
non-null:

- Scalar arrays (`type: array` with `arrayOptions.type` of `id` / `varchar` /
  `enum`) emit `[X!]` instead of `[X]` — in the aggregate type, the Create
  input, and both Update inputs. Source: the `type === 'array'` branch of
  `getGraphqlType` / `getGraphqlCreateType` / `getGraphqlUpdateType`
  (`src/generator/domain/property-mappers.ts`).
- Many-to-many denormalized `<singular>Ids` fields emit `[ID!]` (and
  `[GraphQLString!]` in the aggregate read type) instead of `[ID]` /
  `[GraphQLString]`. Source: four hardcoded lines in
  `…/graphql/__bounded_context_name__-__module_name__.graphql.eta`.

The **list-level** nullability is unchanged and still follows the field's
`nullable` flag: nullable field → `[X!]`, non-null field → `[X!]!`. The bug was
that the element `!` on the aggregate read type was coupled to the `nullable`
flag (`[GraphQLString<%= !prop.nullable ? '!' : '' %>]`); the element `!` is now
unconditional and only the list `!` tracks `nullable`.

## Effect on consumer projects at next `catalyst generate`

- **Modules regenerated after this change harden automatically.** Any module
  with a scalar-array field or a denormalized m2m relationship will see its
  `*.graphql` SDL switch the element from nullable to non-null. The `.origin`
  flow surfaces this as a one-line-per-field diff; accept it.
- **Frontend type tightening.** `[ID!]` materializes as `string[]` (not
  `(string | null)[]`) in `graphql-codegen` output. This resolves the
  `TS2345` on `roleIds` (and any other `<singular>Ids` write control) where a
  `string[]` FormControl value was being assigned to a `(string | null)[]`
  mutation argument.

## Rollout (NOT part of this CLI change)

- Regenerating consumers is a separate, consumer-side step — it is not part of
  shipping the CLI. The immediate driver was the `scope` module in
  `aurora-catalyst`; regenerate ONLY that module with the local CLI
  (`pnpm codegen` against the built `dist/`) to unblock the `roleIds` TS2345.
- All other bounded contexts harden naturally the next time they are
  regenerated for unrelated reasons — no forced sweep required.

## Scope note

This change set was authored alongside (and committed separately from) leftover
edits belonging to the already-archived `add-datetime-property-type` change —
`calculateFormGroupCol`'s `dateTime` case and the `timestamp → number`
assertion in `property-mappers.test.ts`. Those are NOT part of this change's
contract; they are tracked under the dateTime change.
