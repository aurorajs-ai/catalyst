## Context

Aurora needs runtime schema extensibility: an administrator must add a field to an aggregate
**without** editing YAML, regenerating, and redeploying. The proposal already closed the conceptual
model (EAV with typed value columns, metadata in the `tools` BC, one value table per entity, permission
inheritance, i18n-of-data convention). The invariant that shapes every technical choice is the **Aurora
Query DSL**: a default-deny whitelist with no raw SQL and no JSONB-path operator. Any stored value must
stay filterable with the existing grammar (`eq` / `in` / `contains` / `overlap` and EXISTS over a
relation), which is why JSONB was rejected and EAV mapped onto a first-class Drizzle relation was chosen.

This document is the **HOW at the architectural level**. It records the ADR-style decisions, honors the
governing Harness Rules, and resolves the three open questions the proposal delegated here:

1. How the cross-BC reference `<entity>_custom_field_value.definition_id → tools.custom_field_definition`
   is materialized (soft reference vs hard FK vs bridge).
2. The exact opt-in flag in the aggregate YAML and what `aurora-catalyst-cli` emits for it.
3. The source of truth for the product's supported locales (to drive `label_i18n` and
   `translated_locales`).

It does not enumerate tasks (that is the next phase) and does not restate the proposal's motivation.

## Goals / Non-Goals

### Goals

- A reusable **custom-fields** capability as the 4th tool of the `tools` BC (metadata aggregates +
  global `customField.manage` permission + the i18n-of-data convention).
- A **per-entity typed EAV value table**, opt-in via one YAML flag, emitted by the generator with a real
  FK to the parent and a first-class `customFieldValues` relation so the DSL can filter parents via EXISTS.
- Cross-BC resolution of definitions that **complies with HR-BRIDGES-001** (no `@app`→`@app` import).
- Search/filter parity: custom-field columns behave like static columns through an extension point in the
  frontend `buildSearchWhere` / `buildFilterWhere`, **permission-aware**, with no change to the DSL grammar.
- A definitive, single source of truth for supported locales, reused on both stacks — no new config surface.

### Non-Goals

- Option B (a custom field that references another aggregate) — designed, out of v1.
- **Ordering** by a custom field — the DSL top-level `order` dot-path is to-one; `customFieldValues` is
  to-many, which the backend rejects (would duplicate parent rows). Out of v1.
- **Per-field ACL** — values inherit the parent's permissions; fine-grained permissions require a real
  ad-hoc column. Out of v1.
- Any data migration — this is a new capability with no existing data to backfill.
- The `webhook` tool remains unimplemented and untouched.

## Decisions

### D1 — Cross-BC reference: soft reference (plain `uuid`) + a zero-leak read port (resolves Open Question 1)

**Decision.** `<entity>_custom_field_value.definition_id` is a plain `uuid` column with **no physical
cross-schema foreign key** to `tools.custom_field_definition`. Referential integrity and metadata
resolution (type, scale, options, `searchable`/`filterable` flags, `label_i18n`) travel through a
**cross-BC read port** in `@bridges`, following the canonical Hexagonal pattern.

- Port (consumer's outward face): `ICustomFieldDefinitionReader` at
  `@bridges/<consumer-bc>/custom-field/ports/`, returning a **consumer-shaped DTO** (the minimal shape
  the consumer needs to route a value into the correct typed column, round to `scale`, and build search
  predicates) — not the supplier's full model. This is the Anti-Corruption Layer.
- Adapter (supplier's outward face): `ToolsCustomFieldDefinitionReaderAdapter` under
  `@bridges/tools/custom-field/adapters/`, importing the `tools` internal read service intra-BC.
- Wiring: **zero-leak variant** (the project standard since 2026-05-24) — the adapter is registered in
  `ToolsModule` and only the adapter is exported; the bridge in `BridgesModule` maps the token via
  `useExisting`. No wholesale `[...ToolsServices]` export.

**Why soft reference, not a hard FK.** The generated Drizzle schema template deep-imports the target
table to emit `.references(() => <Target>Table.<col>)`. A hard FK from a **consumer** BC's value table into
`tools.custom_field_definition` would force the consumer's `*.schema.ts` (under `@app/<consumer-bc>/`) to
`import` from `@app/tools/.../schema` — a direct `@app`→`@app` cross-BC import, which is exactly what
**HR-BRIDGES-001 (blocking)** forbids. The soft reference keeps the consumer schema pure; the only cross-BC
contact point is the bridge adapter. This also decouples per-consumer DDL/deploy ordering from the physical
existence of the `tools` table.

**Intra-BC FK stays hard.** The value table's FK to its **parent** aggregate lives in the same BC/schema, so
it is a normal `.references()` hard FK (intra-BC DI, not governed by HR-BRIDGES-001) — this is what makes the
`customFieldValues` relation first-class and the DSL EXISTS filter work.

**HR compliance.** HR-BRIDGES-001 COMPLY (cross-BC via bridge, no `@app`→`@app`), HR-PORTS-001 COMPLY (the
port lives under `@bridges`, consumer stays clean), HR-ACL-001 COMPLY (the DTO is built from canonical
`@api/graphql` types / real runtime mapping in the adapter — no `as unknown as`), HR-BARRELS-002 COMPLY
(adapters in their `@bridges` sub-barrel).

**Rejected alternatives.** (a) Hard cross-schema FK — violates HR-BRIDGES-001 via the schema import and
couples consumer DDL to tools. (b) Duplicating definition metadata into each consumer BC — drift and a
second source of truth for the same catalog.

### D2 — YAML flag `hasCustomFields` and generator emission (resolves Open Question 2)

**Decision — the flag.** A top-level boolean `hasCustomFields: true` on the aggregate's `*.aurora.yaml`,
mirroring the existing top-level capability booleans (`hasOAuth`, `hasTenant`, `hasAuditing`). It is a
data/infrastructure concern, not a `front.*` display meta-property, so it belongs at the aggregate root, not
under `front`. Default absent/false → **no change** for aggregates that do not opt in (non-breaking, as the
proposal requires).

**Decision — what `aurora-catalyst-cli` emits when `hasCustomFields: true`.** The generator produces a
value table as a **satellite of the parent module** (no separate `.aurora.yaml` aggregate — the shape is
derived, not authored), plus the wiring that makes it a first-class relation:

1. **Drizzle schema** — a value table `<bc>_<module>_custom_field_value` with: `id`, `rowId`, `<module>Id`
   (hard FK to parent, intra-BC `.references()`), `definitionId` (`uuid`, soft ref, **no** `.references()`),
   the typed value columns `value_text` (text), `value_number` (numeric — round to the definition's `scale`
   **before** persisting, per the FieldSchema decimal gotcha), `value_date`, `value_boolean`, `value_option_id`
   (`uuid`), `value_option_ids` (`uuid[]` via the existing `uuid('...').array()` builder already used for
   denormalized M2M), and timestamps. Indexes on `<module>Id`, `definitionId`, and the option columns used by
   search. A **UNIQUE constraint on (`<module>Id`, `definitionId`)** enforces one value row per
   (parent, definition): the relation is functionally to-one, so a re-submitted value UPDATEs the existing row,
   never inserts a duplicate. (`rowId` is the standard Aurora row-identity column — confirm it matches the
   framework's generated aggregate columns during apply; it is NOT a polymorphic discriminator, which we
   rejected.)
2. **Drizzle relation** — `customFieldValues` one-to-many on the parent (and its inverse), so the ORM
   eager-loads it and the formatting pipeline recurses.
3. **Relation whitelist** — the per-BC relation declaration the DSL validator reads, so
   `where: { customFieldValues: { and: [...] } }` passes the default-deny check (an unknown relation is
   rejected).
4. **GraphQL + resolver** — the `customFieldValues` field on the aggregate type and its resolver, first-class.
5. **FieldSchema `relation` entry** — so `@Format`/`@ApplySchema` format nested value rows automatically.
6. **Frontend fusion point** — the runtime merge of static (generated) columns + dynamic (custom-field)
   columns, permission-aware (see D3/D4).

**Where in the generator.** Templates are `.eta` under `aurora-catalyst-cli/src/templates/codegen/`. The
value table is emitted from a new partial/emitted-file gated on `it.schema.hasCustomFields`, sibling to the
parent module's existing
`.../infrastructure/drizzle/<bc>-drizzle-<module>.schema.ts.eta`, i.e. a dedicated
`<bc>-drizzle-<module>-custom-field-value.schema.ts` plus the relation/whitelist/GraphQL additions. This
keeps the consumer repo editing **generated files directly** with `.origin` reconciliation — no parallel
module (**HR-CODEGEN-001 COMPLY**, **HR-MODULES-001 COMPLY**: the emitted surface registers into the
generated `<bc>.module.ts` by barrel-and-spread). Any hand-written flow beyond the standard CRUD follows
barrel-and-spread + composite handler (**HR-FLOWS-001 COMPLY**).

**Rejected alternative.** Modeling the value table as its own authored `.aurora.yaml` aggregate per entity —
rejected: it duplicates boilerplate per consumer and detaches the table's shape from the flag that owns it.

### D3 — Locale source of truth: reuse the existing lang list on both stacks (resolves Open Question 3)

**Decision.** Reuse the **existing** system-language source; introduce **no** new config and do **not** use
the key-value tool.

- **Backend**: `coreLangs` (`backend/src/@aurora/modules/lang/core-langs.ts`) served by
  `CoreGetLangsService` (the framework abstraction, already wired in the `@Global` `SharedModule`). The
  `isActive` flag marks enabled locales (today `en`, `es`); `iso6392` (`en`, `es`) is the natural key for the
  `label_i18n` map and `translated_locales`. Custom-field handlers/validators inject `CoreGetLangsService`
  **directly** (it is an upstream framework abstraction — the cross-BC port pattern explicitly does NOT apply
  to it) to validate `label_i18n` keys against active locales and to compute `translated_locales`.
- **Frontend**: `LangService` (`@aurora/modules/lang`), already the documented "single source of truth for
  system languages across the admin". The admin panel renders one label/search input per
  `LangService.active()` entry; `translated_locales` is the subset of active locale codes the operator filled.

**Do not conflate with transloco.** `transloco.config.ts availableLangs` (`['en', 'es']`) is **UI-string**
i18n (component copy scopes), a different concern from **data** i18n (`label_i18n`). The data-i18n locale set
comes from the lang list above, not from transloco.

**Rejected alternative.** A key-value tool entry for supported locales — rejected: it duplicates the
canonical lang catalog, is not multi-tenant, and would drift from `coreLangs`. (catalyst-tools consulted;
key-value does not apply here.)

### D4 — Search/filter: permission-aware synthetic columns over the `customFieldValues` relation

**Decision.** Extend the frontend builders (`buildSearchWhere` / `buildFilterWhere` under
`@aurora/components/data-table/lib/`) with an extension point for **synthetic** custom-field columns. The
static/relation behavior is unchanged; the custom-field semantics live in the new `custom-field-search`
capability. A synthetic column compiles to an EXISTS predicate over the relation:
`{ customFieldValues: { and: [ { definitionId: { eq } }, { <value_col>: <op> } ] } }`.

- **General search of a `select`/`multiselect`** → **client-side resolution**, NOT a server-side join. The
  option catalog is already loaded to render the field; the frontend matches the term against each option's
  `search_text` in memory (active locale), resolves the matching `optionId`s, and emits
  `{ customFieldValues: { and: [{ definitionId: { eq } }, { value_option_id: { in: [...] } }] } }` (select) or
  `value_option_ids` with `overlap` (multiselect). **Why not a server-side `option.search_text` join:**
  `search_text` lives on `tools.custom_field_option` but the value table lives in the **consumer BC** — a
  `value → option` join is a cross-BC relation, exactly what D1 forbids (the same reason `definitionId` is a soft
  ref). Client-side resolution keeps the DSL grammar and the BC boundary intact. (Rejected alternative:
  denormalize `search_text` onto each value row — reintroduces the write-time fan-out we avoided by placing it on
  the option.)
- **General search of a `text`** → `value_text` (`iLike`) directly.
- **General search of `number`/`date`/`boolean`** → **not part of general (text) search** (an `iLike` over a
  numeric/date/boolean column is a type mismatch). Only `text` and `select`/`multiselect` are `searchable` for
  the general box; the rest are reachable only through per-column filters.
- **Per-column filter of a select** → `value_option_id` (`eq` / `in`); multiselect → `value_option_ids`
  (`contains` / `overlap`), native DSL, no fan-out.
- **Scoping gate — NOT per-field ACL.** A synthetic column is produced only when its definition's group is
  associated to the queried entity AND the account can query the parent list. Because values inherit the
  parent's permissions (no per-field ACL), there is **no per-definition permission check** — the whole
  custom-field column set is available iff the user can see the entity. The scoped definition list enters the
  builders via `input()`/a port, never via a cross-layer import from `@app` (**HR-PORTS-001 COMPLY**).

Values inherit the parent's permissions (no per-field ACL), which closes the search-time leak (a user who
cannot read the parent never reaches its values). This is the surface that triggers `/security-review`.

### D5 — Test strategy and runners (TDD active: red → green → refactor)

TDD is mandatory for this Complex change. Write the failing test first, see it fail, then implement. Scope
each run to the touched workspace.

- **Backend (NestJS / Jest)** — `pnpm --filter <backend-pkg> test`, scoped to the file/module under test.
  Cover: value-column routing by definition `type` and rounding to `scale` before persist
  (BR-TOOLS-CUSTOM-FIELD-002); `key` immutability after creation (BR-TOOLS-CUSTOM-FIELD-001); permission
  inheritance / no per-field ACL (BR-TOOLS-CUSTOM-FIELD-003); the bridge adapter mapping to the consumer DTO
  (mock the port per the cross-BC skill); `translated_locales` computed from the active lang list. Gotcha:
  `@ApplySchema` / `@Format` fire inside `TestingModule` (the decimal handler validates digits — round to
  `scale` first or the test payload throws on precision).
- **Frontend** — `pnpm --filter <frontend-pkg> test`. Cover the extended builders: synthetic-column output
  shape (nested EXISTS over `customFieldValues`), permission-aware omission of hidden definitions, select
  general search → `option.search_text iLike`, per-column select → `value_option_id eq/in`, multiselect →
  `contains`/`overlap`. Assert the produced `where` object, not a mock echo.
- **Generator (`aurora-catalyst-cli`, `.eta`)** — `pnpm --filter @aurorajs.dev/catalyst-cli test`. Per the
  TDD rule for CLI-generated files, test the **template** (golden/snapshot of the emitted output for a fixture
  aggregate with `hasCustomFields: true`), never the emitted artifact in the consumer repo.

Verification gates after implementation: `judgment-day` (dual review) and `/security-review` (fresh context,
mandated by the new permission and permission-inheritance-in-search surface).

### D6 — Read authorization, `required` enforcement, and value lifecycle (resolves review findings F2/F3/F5)

**Read authorization.** `customField.manage` gates only **writes** to the metadata (create/edit/delete/reorder
of group/definition/option/association). The **read** (`get`/`paginate`) of definitions/groups/options — needed
by any consumer to render its custom-field form and columns — MUST be available to any authenticated account
**without** `customField.manage`; otherwise non-admin users could not see their own custom fields. The
mutating operations get `customField.manage`; reads keep the standard authenticated guard. (Server-side
resolution via the bridge port bypasses `@Auth` and is unaffected.)

**`required` enforcement.** `required` is validated at the **value-submission boundary** for an entity (the
custom-fields form submits its values together): a submission that leaves a `required` definition — among the
definitions of the entity's associated groups — without a non-null value is rejected. It is NOT enforced
atomically inside the parent aggregate's generated create handler (which is unaware of custom fields);
cross-consistency between parent creation and value submission is out of v1.

**Value lifecycle (orphans).** Metadata changes **never destroy** persisted values. Soft-deleting a definition
with live values retains the values and marks the definition inactive (the reader raises not-found/inactive, so
they stop surfacing). Disassociating a group from an entity retains that entity's existing values for the
group's definitions but stops surfacing them (re-surfaced on re-association). Hard destruction of orphaned
values is a deliberate, separate admin action, out of v1.

## Risks / Trade-offs

- **Per-entity value table vs polymorphic shared table** (decided: per-entity). Per-entity gives a real FK to
  the parent, a first-class Drizzle relation, and good locality, so the DSL EXISTS filter and the formatting
  pipeline work with no special-casing. Cost: generator complexity and N tables (one per opted-in aggregate).
  The polymorphic table was rejected — it has no FK, fights the per-BC `relations.ts` whitelist, and has poor
  locality with UUID v4 parents.
- **Typed EAV columns vs JSONB** (decided: typed EAV). JSONB is not filterable under the DSL (no path
  operator, default-deny), so it would break the framework invariant. Typed columns map directly to existing
  operators. Cost: a wide, sparse value row (most `value_*` columns null on any given row) and one row per
  (entity, definition). Accepted as the price of DSL compatibility.
- **`search_text` denormalized on the option vs join/fan-out** (decided: denormalize). Storing the
  all-locale concatenated plain text on the option makes general search a single `iLike`, avoiding a fan-out
  join across per-locale label rows at query time. Cost: `search_text` must be recomputed when an option's
  labels change (denormalization maintenance). Accepted for query simplicity and performance.
- **Soft reference has no DB-level integrity.** A `definitionId` could point at a deleted definition. Mitigated
  by resolving through the port (which raises `NotFound` like the canonical `IIamClientReader`) and by soft-
  deleting definitions rather than hard-deleting when values exist. This is the deliberate trade for HR
  compliance.
- **Generator change lives in a separate repo** (`aurora-catalyst-cli`) and must be released before the
  consumer repo can opt in. Sequencing risk — see Migration Plan.
- **Wide value table performance** at scale (many definitions × many parents). Indexes on `<module>Id`,
  `definitionId`, and the option columns are emitted; revisit partial indexes if a hot aggregate proves it.

## Migration Plan

No data migration (new capability). The rollout is ordered by dependency:

1. **`tools` metadata** — author `custom-field-group`, `custom-field-definition`, `custom-field-option`
   YAML + the `custom-field-group-entity` M2M; generate; add the "Custom fields" admin subsection.
2. **Permission** — seed the global `customField.manage` permission (role assignment stays manual via the IAM
   panel, per the project convention).
3. **Generator** — implement `hasCustomFields` emission in `aurora-catalyst-cli` (`.eta`), test the templates,
   release the CLI.
4. **Bridge** — add `ICustomFieldDefinitionReader` port + `ToolsCustomFieldDefinitionReaderAdapter` (zero-leak).
5. **Pilot opt-in** — set `hasCustomFields: true` on one pilot aggregate, regenerate, reconcile `.origin`.
6. **Frontend** — extend `buildSearchWhere` / `buildFilterWhere` with the permission-aware synthetic-column
   extension point and wire the static+dynamic column fusion.

## Open Questions

None that block the design. Two implementation-level details to confirm during `apply` (neither changes the
public surface):

- Whether `translated_locales` is **stored** (denormalized alongside `label_i18n`) or **computed** on read.
  Hypothesis: store it (cheap, and lets the DSL filter by presence of a locale without a JSONB path operator).
- Exact emitted-file placement of the value-table schema (dedicated sibling file vs appended to the parent's
  schema file). Hypothesis: dedicated sibling file, for clean `.origin` reconciliation.
