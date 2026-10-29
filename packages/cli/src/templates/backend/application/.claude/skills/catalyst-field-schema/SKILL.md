---
name: catalyst-field-schema
description: >
  Teach the declarative data-access layer of the Aurora Catalyst backend: the `FieldSchema`
  interface and 21 type handlers, the three decorators `@ApplySchema` / `@Format` / `@Sanitize`
  (with decision tree and `payloadIndex` option), the `Obj.diffAtomic` / `Obj.diff` pair, and the
  BACKEND APPLICATION of the Aurora Query DSL — `queryStatement` vs `constraint` in handlers,
  Drizzle translation gotchas (unknown-relation crashes, per-BC relation declarations, the two-step
  read and its order/aggregation join constraints), and the `FieldSchema` formatting pipeline over
  eager-loaded relations. The DSL LANGUAGE ITSELF (the `QueryStatement` shape, the 13-value
  `WHERE_OPERATOR` vocabulary, `LOGICAL_OPERATOR`, the `relations` block, ORM-neutral and shared
  with the frontend) is taught by `catalyst-query-dsl` (monorepo root) — read that first, this skill
  covers backend-only mechanics on top of it. The skill is CLI-first: `*.field-schema.ts` files are
  generated from the module's YAML `aggregateProperties`. Trigger: wiring `@ApplySchema` / `@Format`
  / `@Sanitize` on any `*.handler.ts`; composing a `QueryStatement` (`where` / `relations` / `order`
  / `limit` / `offset` / `aggregation`) INSIDE a backend handler; reaching for an operator (`iLike`,
  `in`, `between`, `eq`, `and`, `or`, …) in backend code; reasoning about a `*.field-schema.ts`
  file; understanding what `type: 'password'` / `type: 'timestamp'` / `type: 'enum'` does at
  runtime; computing a persistence delta with `Obj.diffAtomic` inside an update handler (per
  `HR-PERSISTENCE-001`, never `Obj.diff`). Fires even if the user says only "add a field to tag" or
  "filter accounts by email pattern" — Step 0 of this skill routes the YAML + regenerate case and
  the query side respectively. Does NOT apply to YAML authoring itself (use `catalyst-schema` for
  that), does NOT replace full-module audits (use `catalyst-review-module`), and does NOT own the
  DSL language reference (use `catalyst-query-dsl` for that, on either stack).
license: MIT
metadata:
  author: aurora
  version: '1.0'
---

## Step 0 — CLI-First Gate (Read Before Anything Else)

Before touching any file, answer: **"should I be writing this file by hand at all?"** The
`*.field-schema.ts` files are CLI-generated from the module's YAML `aggregateProperties`, same as
handlers, services, controllers, resolvers, DTOs. Hand-editing a field-schema bypasses the
generator; the next `catalyst generate` detects the integrity-hash mismatch and emits a `.origin`
conflict.

Route every field-schema task through one of these three branches.

```
┌──────────────────────────────────────────────────────────────────────┐
│  What do you actually need?                                          │
└────────────────────────────┬─────────────────────────────────────────┘
                             │
   ┌─────────────────────────┼─────────────────────────┐
   │                         │                         │
   ▼                         ▼                         ▼
┌──────────────┐   ┌───────────────────────┐   ┌──────────────────┐
│ Add / change │   │ Change a type's       │   │ Hand-edit a      │
│ a field      │   │ fundamental behavior  │   │ *.field-schema.ts│
│              │   │ (e.g. password's      │   │ file directly    │
│              │   │ bcrypt rounds, a new  │   │                  │
│              │   │ type handler)         │   │                  │
└──────┬───────┘   └───────────┬───────────┘   └─────────┬────────┘
       │                       │                         │
       ▼                       ▼                         ▼
Edit YAML               Upstream change to         STOP.
aggregateProperties.    @aurorajs.dev/core-back.   Surface to user.
Run catalyst generate.  Out of scope for this      The next regen will
CLI (re)generates       skill. File an issue       overwrite or emit a
*.field-schema.ts.      or SPEC in the CLI         .origin conflict.
                        ROADMAP.

Read                                              If you truly need a
`references/field-                                hand edit (rare),
schema-and-decorators                             document WHY in a
.md` for the semantics                            code comment and
of the generated                                  accept the .origin
schema.                                           review cycle on
                                                  every regeneration.
```

**The regeneration command** (same as handler-composer's Step 0):

```bash
catalyst generate back module --name=<bounded-context>/<module> --force
```

Full command documentation, YAML switches, and lockfile interaction:
[`catalyst-handler-composer/references/cli-first-workflow.md`](../catalyst-handler-composer/references/cli-first-workflow.md).

Only once Step 0 has routed the task — and the target file exists on disk — proceed to the
pre-flight checklist below.

## When to Use

- Wiring `@ApplySchema`, `@Format`, or `@Sanitize` on a handler's `main()` method.
- Deciding which of the three decorators to reach for given the handler's input/output shape.
- Reading a `*.field-schema.ts` file to understand what a field declares about its type,
  nullability, length, enum values, or `rules`.
- Composing a `QueryStatement` — `where` predicate, `relations` block, `order`, `limit`, `offset`,
  `aggregation`.
- Reaching for an operator (`iLike`, `in`, `between`, …) or a logical connector (`and`, `or`, `not`)
  to express a filter predicate in a custom handler.
- Computing a persistence delta between an incoming payload and the persisted record via
  `Obj.diffAtomic` (the shallow-emission, deep-comparison sibling of `Obj.diff` —
  `HR-PERSISTENCE-001` requires it for any object handed to an update/upsert service; `Obj.diff`
  stays correct for change detection or a structural/positional report).

This skill is **COMPOSE / REFERENCE** — it teaches how to use the declarative layer. For full-module
audit see `catalyst-review-module`; for YAML authoring itself see `catalyst-schema` (monorepo root
scope). For the Aurora Query DSL language itself (shape, operators, orthogonality rule) see
`catalyst-query-dsl` (monorepo root) — this skill only covers its backend-specific application.

## Pre-flight Checklist (Blocking)

**Prerequisite**: Step 0 has already routed the task. With the file in hand, match the task shape
against this table and read the referenced file in full before editing code.

| Task shape                                                                                                | Reference to read                                                                             |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Wiring `@ApplySchema` / `@Format` / `@Sanitize` on a handler                                              | [`references/field-schema-and-decorators.md`](references/field-schema-and-decorators.md)      |
| Reasoning about a `*.field-schema.ts` entry (type, nullable, rules, …)                                    | [`references/field-schema-and-decorators.md`](references/field-schema-and-decorators.md)      |
| `Obj.diffAtomic` usage inside an update handler (persistence delta)                                       | [`references/field-schema-and-decorators.md`](references/field-schema-and-decorators.md)      |
| Composing a `QueryStatement` (`where` / `relations` / `order` / pagination) — language basics             | `catalyst-query-dsl` (monorepo root) `SKILL.md` + `references/query-language.md`              |
| Composing a `QueryStatement` inside a backend handler — `queryStatement` vs `constraint`, Drizzle gotchas | [`references/query-statement.md`](references/query-statement.md)                              |
| Picking a DSL operator (`iLike`, `in`, `between`, `and`, …)                                               | `catalyst-query-dsl` `references/query-language.md`                                           |
| Loading a relation via `relations` (recursive formatting via `relation` entries)                          | [`references/query-statement.md`](references/query-statement.md) — read "Relation formatting" |
| Hand-edit a `*.field-schema.ts` file                                                                      | **BLOCK** — return to Step 0 above                                                            |

## Decorator Decision Tree (Compact)

Full discussion in
[`references/field-schema-and-decorators.md`](references/field-schema-and-decorators.md); this is
the 20-second version.

```
Does the handler RECEIVE a payload?
  │
  ├── No  → @Format(schema)   (read handlers: findById, find, get, paginate)
  │
  └── Yes
        │
        └── Does the handler RETURN the entity?
              │
              ├── Yes → @ApplySchema({ schema, operation })   (create, update-by-id, delete with return)
              │
              └── No  → @Sanitize({ schema, operation })       (write-only flows, no entity in response)
```

`@ApplySchema` and `@Sanitize` accept ONLY the options-object form; the bare `@ApplySchema(schema)`
/ `@Sanitize(schema)` array form no longer compiles. `operation: 'create' | 'update'` is REQUIRED —
it gates whether a `createOnly` key present in the payload gets rejected. Declare `'update'`
whenever the write can reach a row that already exists (update-by-id, bulk update, upsert, and any
hand-written handler that updates or upserts an existing row); declare `'create'` only when the
write can only ever insert a new row. Non-zero-index payload? Add `payloadIndex: N` to the same
object: `@ApplySchema({ schema, operation, payloadIndex: N })` (`@Format` has no `payloadIndex` or
`operation` — it operates on the return value and knows no write operations).

## What `type: 'decimal'` does at runtime

A `decimal` field is a JavaScript `number` on read AND on write — never a string, on either side of
the pipeline. Postgres returns a `numeric` column as text (`"21.00"`); on read, `format` converts it
back to a `number`, and fails loudly (an `Error` naming the field and the received value) on
anything that is not that plain numeric text, `null`, `undefined`, or an already-finite number.
Drizzle casts `numeric` to text inside relational JSON aggregation too (`castInJson: castToText` in
its codecs), so a row loaded through a relation also reaches `format` as text; the number
pass-through covers a record a handler builds itself, not one read from the database. On write,
`validate` checks the declared `decimals: [precision, scale]` digit-by-digit: integer digits plus
fraction digits together against `precision`, and fraction digits alone against `scale` — it does
NOT check the integer part alone against `precision − scale`. `precision` is capped at 15
significant digits — the largest count a JS `number` round-trips exactly (text → number → text) —
and `catalyst generate` rejects a `decimals` entry above that bound at YAML load time, before any
file is written. Full reference: `TYPE-HANDLERS.md` in `@aurorajs.dev/core-back`.

## Anti-patterns

1. **Hand-editing `*.field-schema.ts`.** → Edit the YAML's `aggregateProperties` and run
   `catalyst generate back module --name=<bc>/<module> --force`. The generator owns the file.

2. **String-literal/bracketed operators** (`'[iLike]'`, `'[eq]'`, `'[and]'`, …). → That is the
   legacy Sequelize wire shape, rejected outright by the Aurora Query DSL's default-deny validator.
   Use the bare lowercase DSL keys (`{ iLike: ... }`, `{ eq: ... }`, `{ and: [...] }`); for typed
   constants in a dynamic build, import `WHERE_OPERATOR` / `LOGICAL_OPERATOR` from
   `@aurorajs.dev/core-back`.

3. **Adding a manual `formatRecord()` call on a relation loaded via `relations`.** → Not needed
   since `@aurorajs.dev/core-back@1.1.0` (capability `schema-pipeline`). The pipeline recurses
   through `relation` entries emitted by the CLI-generated schemas, applying each handler to nested
   sub-records automatically. A legacy manual call is a red flag: it masks the fact that the
   generated `FieldSchema` may not declare the expected `relation` entry. Delete the manual call and
   verify the schema includes `{ name: '<alias>', type: 'relation', cardinality, target }`.
   Requirements: consumer on `core-back@>=1.1.0`, schemas regenerated by a CLI that emits `relation`
   entries. See [`references/query-statement.md`](references/query-statement.md) "Relation
   formatting" section.

4. **Duplicating `FieldSchema` validation inside the handler's `main()`.** → `@ApplySchema` already
   enforces `maxLength`, `nullable`, `enumOptions`, and declared `rules`. A redundant
   `if (payload.name.length > 128) throw …` check is dead code. Keep only business validation the
   FieldSchema cannot express.

5. **Constructing Value Objects inside the handler.** → Catalyst has no Value Object layer. The
   validation + modification concern is delegated to `FieldSchema` + type handlers via
   `@ApplySchema`. If a `Password` VO would have encapsulated bcrypt+masking, `type: 'password'`
   already does it.

6. **Calling `formatRecord` or `sanitizeRecord` directly instead of via a decorator.** → The
   decorator resolves the options from `handlerMeta` and picks the direction for you. A direct call
   duplicates that wiring and drifts away from it. No exceptions remain — the pre-1.1.0 "manual
   format on included relation" workaround is obsolete (see anti-pattern #3).

## Naming Conventions

| Artifact          | Pattern                          | Example                   |
| ----------------- | -------------------------------- | ------------------------- |
| Field-schema file | `<pkg>-<module>.field-schema.ts` | `iam-tag.field-schema.ts` |
| Exported constant | `<Pkg><Module>FieldSchema`       | `IamTagFieldSchema`       |
| Folder placement  | `@app/<pkg>/<module>/domain/`    | `@app/iam/tag/domain/`    |

Placement, naming, and folder structure of every artifact — including where a field-schema sits
within the module tree — are covered by `catalyst-project-structure`.

## Cross-references

- **`catalyst-query-dsl`** (monorepo root) — the Aurora Query DSL language itself: `QueryStatement`
  shape, operator tables, the filter-parents-vs-shape-children orthogonality rule, validation caps,
  legacy migration table. Canonical on both backend and frontend. Read it before
  `references/query-statement.md`, which only covers this skill's backend-specific application.
- **`catalyst-handler-composer`** — where the decorators land (handler `main()`). This skill
  explains the declarative layer; handler-composer explains how the handler orchestrates the call
  around it.
- **`catalyst-project-structure`** — folder layout (`@app/<bc>/<mod>/domain/` is where field-schemas
  live).
- **`catalyst-schema`** (monorepo root scope) — YAML `aggregateProperties` authoring, including
  `relationship` metadata that does NOT flow into the generated field-schema. Go there when you need
  to edit the YAML to change what the field-schema generator produces.
- **`catalyst-nestjs-primitives`** — catalyst's NestJS primitives: `@Auth` composite +
  `AuthenticationJwtGuard` + `AuthorizationPermissionsGuard`, upstream decorator catalog
  (`@Timezone`, `@Auditing`, `@CurrentAccount`, `@ContentLanguage`, `@TenantPolicy`,
  `@TenantConstraint`), the dual REST/GraphQL context pattern, and the `dPermissions.all`
  convention. Read this when writing or reasoning about guards, interceptors, pipes, filters, or
  custom decorators.
- **`catalyst-backend-testing`** — testing conventions for catalyst backend, including the critical
  gotcha that `@ApplySchema` / `@Format` / `@Sanitize` fire in `TestingModule` (a test's payload
  gets bcrypt-hashed before reaching the service mock; `@Format` masks return values). Required
  reading before writing any test that touches a handler decorated with these.
- **SPEC-07** in `packages/cli/ROADMAP.md` — ✅ completado (core-back@>=1.1.0 + CLI que emite
  entries `relation`). El pipeline recursa automáticamente por las relaciones declaradas.
  Cross-referenced from the "Relation formatting" section of `references/query-statement.md`.
