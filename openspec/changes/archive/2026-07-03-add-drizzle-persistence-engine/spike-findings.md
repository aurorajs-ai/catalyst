# SPIKE findings — drizzle-orm@1.0.0-rc.4 (RQB v2)

Throwaway exploration for task group 1. Verified empirically against a disposable Postgres
(docker `postgres:16-alpine`, container `drizzle-spike-pg`, port 5434) using two related tables
(`spike_roles` 1—N `spike_users`) defined with `defineRelations`. Spike code lived in
`aurora-core-back/spike-tmp/` (`schema.mjs`, `run.mjs`, `run-b2.mjs`) and was deleted after this
report was written; it does not ship.

**Versions**: `drizzle-orm@1.0.0-rc.4` (`"type": "module"`, ESM-only — no CJS export), `pg@8.22.0`,
Node v24.16.0. Driver entrypoint used: `drizzle-orm/node-postgres`.

## (a) Parent-order-by-relation-column in RQB v2

**Confirmed impossible, as expected — and the core-builder join fallback works.**

```js
await db.query.users.findMany({ orderBy: { role: { name: 'asc' } } });
```

fails at query-build time:

```
DrizzleQueryError: Failed query: select "d0"."id" as "id", "d0"."name" as "name", ...
  from "spike_users" as "d0" order by "d0"."role" desc
params:
```

Note the generated SQL is nonsensical (`order by "d0"."role" desc` — it treats the relation key
`role` itself as a bare column identifier on the parent table and silently coerces the direction
to `desc` regardless of the `'asc'` passed inside the nested object). This is not a syntax mistake
on our part: `DBQueryConfigOrderBy` (in `drizzle-orm/relations.d.ts`) is typed only over
`TTableConfig['table']` — i.e. RQB v2's `orderBy` is architecturally scoped to the queried table's
own columns, with no relation-column form in its type. The impossibility is structural, not a
missing runtime feature.

**Fallback via the core select builder (`db.select().from().leftJoin().orderBy()`) works
correctly**:

```js
await db
  .select({ id: users.id, name: users.name, roleName: roles.name })
  .from(users)
  .leftJoin(roles, eq(users.roleId, roles.id))
  .orderBy(roles.name);
// → [ 'Carlos:admin', 'Bob:admin', 'Ana:guest' ]  (ordered by role.name asc)
```

**Design lock-in for group 3**: the DSL translation seam must detect an `order` entry whose
`field` is a dot-path (`'role.name'`) and route the WHOLE query to the core select builder with an
explicit `leftJoin` on that relation, rather than attempting `db.query.<table>.findMany` with a
nested `orderBy`. This is the expected outcome per task 1.3 — not a gate failure.

## (b) JSONB containment param binding (drizzle-orm issue #4935)

**Confirmed: binding a raw JS array directly as a jsonb containment (`@>`) parameter is broken;
binding a JSON-stringified value or a plain object works.**

Four variants tested against `metadata jsonb` with `{"tags": ["vip", "eu"]}`:

| Variant | Param shape | Result |
| --- | --- | --- |
| `sql\`${col}->'tags' @> ${JSON.stringify(['vip'])}\`` | stringified array (string) | ✅ succeeds |
| `sql\`${col}->'tags' @> ${JSON.stringify(['vip'])}::jsonb\`` | stringified array + explicit cast | ✅ succeeds (belt-and-braces) |
| `sql\`${col}->'tags' @> ${['vip']}\`` | **raw JS array** | ❌ fails |
| `sql\`${col} @> ${{ tags: ['vip'] }}\`` | raw plain object | ✅ succeeds |
| `sql\`${col} @> ${{ tags: ['vip'] }}::jsonb\`` | raw plain object + explicit cast | ✅ succeeds |

The raw-array failure:

```
DrizzleQueryError: Failed query: select "id", "name" from "spike_users"
  where "spike_users"."metadata"->'tags' @> ($1)
params: vip
```

`node-postgres`'s parameter serializer flattens a bound JS **array** into Postgres array-literal
wire format (here degenerating to the bare scalar `vip`, losing the JSON shape entirely), whereas a
bound plain **object** is JSON-stringified automatically by the driver. This is exactly issue
#4935: arrays passed as jsonb-containment operands need an explicit `JSON.stringify(...)` (the
object case does not need it, since `pg` already JSON-encodes objects).

**Design lock-in for group 3**: the translation seam's `contains`/`overlap` operators MUST
`JSON.stringify()` any array-shaped RHS value before interpolating it into a `sql` template for a
jsonb column comparison. Plain-object RHS values do not need this treatment but an explicit
`::jsonb` cast is cheap insurance and will be added uniformly for clarity/defensiveness.

## (c) EXISTS-on-parent via nested `where` object

**Confirmed working as designed.** `db.query.users.findMany({ where: { role: { name: { ilike:
'%admin%' } } } })` returns only the parents (`Carlos`, `Bob`) that have a matching `role` —
i.e. RQB v2's nested relation key inside `where` already IS an EXISTS-style parent filter natively;
no special-casing needed beyond passing the DSL's `where` tree through with relation keys intact.

Control case confirming the DSL's `relations` block does NOT filter parents (D2 requirement):
`db.query.users.findMany({ with: { role: { where: { active: { eq: true } } } } })` returns **all
three** parents (`Carlos:admin`, `Ana:null`, `Bob:admin`) — Ana's `role` (guest, inactive) comes
back `null` (filtered out of the shaped relation) but Ana herself is not dropped from the result
set. This is exactly the semantic split D2/the spec requires between `where.role` (EXISTS filter)
and `relations.role.where` (child-shaping only).

## (d) `.returning()` on every write path

**Confirmed working on all four write shapes tested**: `insert().returning()`,
`update().set().where().returning()`, `delete().where().returning()`, and
`insert().values().onConflictDoUpdate().returning()` (upsert) all returned the affected row.

## Gate outcome (task 1.3)

None of (a)–(d) failed irrecoverably. (a) is the anticipated impossibility with a verified,
working fallback (expected per D8/task 1.3 — not an escalation trigger). (b) needed a workaround,
verified and now specified for group 3 (`JSON.stringify` arrays before jsonb containment). (c) and
(d) work natively. **Proceeding to groups 2–3 as planned; no escalation.**

## Addendum (found during group 5 implementation): exact RQB v2 filter grammar

While wiring the repositories against `relationsFilterToSQL` (rc.4), three grammar facts surfaced
that the operator mapping MUST respect (all now encoded + tested in `drizzle.criteria.ts`):

- **Logical connectors are UPPERCASE**: `RelationsFilterCommons` declares `AND`/`OR`/`NOT` (plus a
  `RAW` escape hatch we never emit). Lowercase `and` is rejected at runtime with
  `DrizzleError: Unknown relational filter field: "and"`. Aurora `and`/`or`/`not` → `AND`/`OR`/`NOT`.
- **Leaf array operators are `in`/`notIn`** (per `RelationFieldsFilterInternals`), NOT the
  standalone core-builder names `inArray`/`notInArray`.
- **There is NO `between` leaf** in the RQB filter grammar. Aurora `between: [a, b]` decomposes to
  `{ gte: a, lte: b }`.

Also verified: `relationsFilterToSQL(table, filter)` compiles column-only filters standalone, and
the 4-arg overload (`relationsFilterToSQL(table, filter, relations[key].relations, relations)`)
compiles relation filters into EXISTS SQL — this is how `$count` and the core-builder fallback get
the same where semantics as `db.query.*` without going through RQB.

## Addendum (found during a judge-review FIX pass): `contains`/`overlap` grammar re-verification

A judge review flagged a suspicion that `WHERE_OPERATOR_TO_RQB`'s mapping of Aurora `contains` →
RQB `arrayContains` and `overlap` → `arrayOverlaps` might be invalid RQB v2 filter leaf keys — by
analogy with `inArray`, which the addendum above already documents as REJECTED (RQB v2 uses `in`/
`notIn` instead). Re-verified empirically for `drizzle-orm@1.0.0-rc.4`:

- **`arrayContains`/`arrayOverlaps` ARE valid RQB v2 filter leaf keys** — confirmed by inspecting
  `RelationFieldsFilterInternals` in `node_modules/drizzle-orm/relations.d.cts` (declares both) and
  by compiling a translated `where` through the real grammar: `relationsFilterToSQL(productsTable,
  { tags: { arrayContains: ['vip'] } })` and the `arrayOverlaps` equivalent both produce a real SQL
  condition (`"products"."tags" @> $1` / `"products"."tags" && $1` respectively) against a native
  Postgres array column (`text('tags').array()`). This is now a load-bearing test in
  `drizzle.criteria.spec.ts` ("contains/overlap operators compile through the real RQB v2 grammar").
  The judge's suspicion does NOT hold — this is unlike the confirmed `inArray` rejection.
- **The JSON.stringify mandate from finding (b) above does not apply to the current `contains`/
  `overlap` operators.** `design.md` (D2/D3, line 51) explicitly scopes these two operators to
  "arrays PG" (native Postgres array columns), not JSONB columns — finding (b) was about a
  DIFFERENT, narrower scenario: containment against a NESTED JSONB PATH (`col->'tags' @> value`)
  reached through a hand-written `sql` template, which no current DSL operator expresses. For a
  genuine array column, binding the raw JS array via `arrayContains`/`arrayOverlaps` is exactly
  correct (`bindIfParam` binds it as a `Param` scoped to the column, and `pg` serializes a JS array
  into the Postgres array-literal wire format the column expects) — `JSON.stringify`-ing it here
  would actively BREAK the documented array use case (the driver would bind a JSON string instead
  of an array literal, and `tags @> '["vip"]'` fails against a `text[]` column).
- **Residual gap, explicitly flagged rather than silently left**: if `contains`/`overlap` were ever
  applied to a JSONB column (out of the current documented scope), the finding-(b) bug WOULD
  resurface — confirmed by inspecting `PgJsonb`'s `mapToDriverValue` (`drizzle-orm/pg-core/columns/
  jsonb.cjs`), which is a no-op inherited from the base `Column` class, so no automatic
  JSON-encoding happens for a raw array bound against a jsonb column through this path. The
  DSL/criteria translation seam is intentionally schema-agnostic (D3: it operates on the JSON DSL
  alone, with no visibility into column types), so it has no structural way to detect "this field
  is jsonb, not array" at translation time and dispatch differently. Extending `contains`/`overlap`
  (or introducing a JSONB-specific operator) to cover JSONB columns is future work that would need
  either schema-aware translation or a dedicated JSONB operator — out of scope for this fix pass.

## Cleanup performed

- Spike code (`aurora-core-back/spike-tmp/`) deleted — did not ship.
- Docker container `drizzle-spike-pg` (port 5434) stopped and removed (`--rm` auto-removes on
  stop).
- `drizzle-orm@1.0.0-rc.4`, `pg`, `@types/pg` were added as real `devDependencies` (and will be
  needed as runtime deps once groups 4+ wire the engine) — these are NOT spike-only and remain
  installed for groups 2–3 (the translation seam imports `drizzle-orm` operators directly).
