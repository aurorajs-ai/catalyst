---
name: catalyst-schema
description: >
  Aurora YAML schema analysis and editing. Validates field names, descriptions,
  types, and module semantics following DDD best practices. Trigger: When
  analyzing or editing *.module.yaml files, improving field naming, adding
  descriptions, or validating schema semantics.
license: MIT
metadata:
  author: aurora
  version: '1.3'
  auto_invoke:
    'Analyzing or editing *.module.yaml files, schema validation, field
    semantics'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, WebFetch, WebSearch, Task
---

## When to Use

Use this skill when:

- Analyzing `*.module.yaml` files for quality and consistency
- Editing YAML schemas (creating, updating, or deleting fields)
- Validating field naming conventions and descriptions
- Ensuring module descriptions explain purpose and context
- Reviewing data type appropriateness

**Always combine with:**

- `catalyst-cli` skill when regenerating after YAML changes
- `aurora-project-structure` skill for locating YAML files
- `conventional-commits` skill when committing schema changes

## Detailed References

- [Types & Varchar Standards](types-reference.md) — Type selection guide, byte-optimized varchar lengths
- [Patterns & Workflow](patterns-workflow.md) — Common patterns, analysis/editing workflows, change log template
- [Front Presentation](front-presentation.md) — `grid-select-element` declaration, `front.displayField`, `front.dialogWidth` tokens, form layout (`group`/`span`/`detailSort`), the auto-expand row rule, group-title i18n keys, the `dialog-string-list` / `inline-string-list` widgets for `varchar[]`, the YAML type to list-filter type table

---

## Critical Patterns

### The YAML declares; the framework never infers

Every flag is a decision of the developer for THAT entity only — see the golden rule in the root
`CLAUDE.md` (Golden rules). When analyzing a schema, never propose a flag because a related entity
has it (`hasTenant: true` on a parent says nothing about its children). Point out an apparent
inconsistency and leave the decision to the developer.

`hasCustomFields: true` opts a module into runtime-defined field capture (write path, required
semantics, filtering, frontend wiring) — see `backend/.claude/skills/catalyst-tools/SKILL.md` for
the full contract before setting it.

`auditing: { isActive: true, excludedFields, maskedFields }` (module and pivot level) opts an entity
into transactional data auditing; it replaces the legacy `hasAuditing` boolean, which the loader
rejects. It applies to the entity that declares it and nothing else — see "Module and pivot flag:
`auditing`" in [`types-reference.md`](types-reference.md).

`hasAssistant: true` (module level) opts a module in to the assistant filling its creation form: the
manual compile lists the module's `enum` and `boolean` properties as the `prefill` of its `create`
guided action (`blueprint/<bc>/actions.yaml`, see `catalyst-user-manual`). Both flags must be literal
booleans, or the load fails naming the module (and the property).

- Property level, `hasAssistant: false` excludes that property from the list and from the
  snapshot values; a `readOnly: true`
  property is excluded without declaring it.
- `password` and `encrypted` properties are never fillable, whatever they declare.
- It is a per-module decision (golden rule 1): `hasAssistant: true` on a parent says nothing about its
  children, and the framework never turns it on for a module.
- It has no sheet column; a `catalyst sheets pull` keeps the flags already in the YAML.
- The module's generated `*-form.component.ts` registers with the assisted-form registry
  (`AssistedFormService.register`), listing one descriptor per rendered field (`kind`, label key,
  `enumOptions` as options for an enum, `true`/`false` for a boolean). `password`, `encrypted` and
  `hasAssistant: false` properties are registered as masked (no value, no options sent). A module
  without the flag generates a form with no reference to the registry; the manual compile reads the
  flag as well.

`hasMcp: true` (module level) opts a module in to being read by an external MCP client (a Claude custom
connector): the generated `*.field-schema.ts` of the module carries the YAML `description` of each of its
own scalar entries plus an exported MCP module entry (`<Aggregate>McpModule`: identifier `<bc>/<module>`,
module description, aggregate name, read permission, paginate operation), registered in
`projectMcpModules` of `backend/src/project.composition.ts`. It must be a literal boolean, or the load
fails naming the module; a module that also excludes `paginate` fails generation before any file is
written. It is a per-module decision (golden rule 1): `hasMcp: true` on a parent says nothing about its
children or its relations, and the framework never turns it on. Dropping the flag and regenerating
removes the entry. Because the descriptions become runtime data, write them for a reader who has
never seen the code. See `packages/cli/CLAUDE.md`, "MCP exposure".

### Module Description (REQUIRED)

Every `*.module.yaml` must have a `description` property **before** `aggregateProperties:`.

```yaml
# ✅ CORRECT
version: 0.0.1
boundedContextName: iam
moduleName: permission
description: >
  Module containing the permissions associated with each bounded context, to be
  used to manage access to each API.
aggregateProperties:
  - name: id
```

**Description should explain:** What the module contains, what it's used for, how it relates to other modules.

---

### Mandatory Fields (REQUIRED in all modules)

**All modules MUST include these fields:**

1. `rowId` (after `id`) — `bigint`, autoIncrement, unique
2. `createdAt` (end) — `dateTime`, nullable
3. `updatedAt` (end) — `dateTime`, nullable
4. `deletedAt` (end) — `dateTime`, nullable

**Field order:** `id` → `rowId` → ... module fields ... → `createdAt` → `updatedAt` → `deletedAt`

---

### Field Naming Conventions

| Pattern               | Use For             | Examples                                |
| --------------------- | ------------------- | --------------------------------------- |
| `camelCase`           | All field names     | `firstName`, `orderDate`, `totalAmount` |
| `is*`, `has*`, `can*` | Boolean flags       | `isActive`, `hasChildren`, `canEdit`    |
| `*At`                 | Timestamps          | `createdAt`, `updatedAt`, `publishedAt` |
| `*Date`               | Date-only fields    | `birthDate`, `dueDate`, `invoiceDate`   |
| `*Id`                 | Foreign keys        | `authorId`, `categoryId`, `parentId`    |
| `sort`                | Display/UI ordering | `sort` (NOT `displayOrder`, `order`)    |

---

### `date` vs `dateTime` — Which to Pick

| Type       | Column semantics                                             | Naming | Examples                             |
| ---------- | -------------------------------------------------------------- | ------ | ------------------------------------- |
| `date`     | A calendar day — a Postgres `date` column, no time, no timezone | `*Date` | `birthDate`, `dueDate`, `invoiceDate` |
| `dateTime` | An instant — a Postgres `timestamp` column, timezone-bearing unless `applyTimezone: false` | `*At`  | `createdAt`, `updatedAt`, `expiresAt` |

Pick `date` when the field answers "which day", never "at what moment" — a birthday has no hour.
Pick `dateTime` when the field marks a moment in time that could be compared, ordered, or displayed
with an hour — an audit timestamp, an expiry instant. The `*Date`/`*At` naming convention above is
the preferred signal of this choice for new fields, but the suffix never decides the type: an
`*At` property is legitimately a `date` when the field answers "which day". Decide by the question
the field answers. What each type then does at runtime — column, wire shape, handler, form seed,
display — is in `types-reference.md` → "How a date value travels".

---

### Field Descriptions (MANDATORY)

**Every field MUST have a description that explains WHY, not WHAT:**

```yaml
# ❌ BAD
- name: price
  type: decimal
  description: The price of the book

# ✅ GOOD
- name: price
  type: decimal
  decimals: [10, 2]
  description: >
    Retail price in the store's base currency. Does not include taxes or
    discounts. Used as base for price calculations.
```

---

### ID Fields (CRITICAL RULE)

**Fields of type `id` MUST NOT have a `length` property.**

```yaml
# ✅ CORRECT
- name: id
  type: id
  primaryKey: true

# ❌ INCORRECT
- name: id
  type: id
  length: 36  # ← DELETE THIS
```

---

### Relationship Fields (CRITICAL RULE)

| Side                      | Has FK? | Use                                      |
| ------------------------- | ------- | ---------------------------------------- |
| Child/Many (invoice-line) | YES     | `type: id` + `relationship` block inside |
| Parent/One (invoice)      | NO      | `type: relationship` (navigation only)   |
| Many-to-many              | NO      | `type: relationship` + `pivot` config    |

**⚠️ NEVER define both `invoiceId` (type: id) AND `invoice` (type: relationship) in the SAME module.**

```yaml
# ✅ child.module.yaml - ONLY the FK field
- name: parentId
  type: id
  relationship:
    type: many-to-one
    field: parent
    aggregateName: MyParent
    modulePath: my-context/parent

# ✅ parent.module.yaml - ONLY the navigation property
- name: children
  type: relationship
  relationship:
    type: one-to-many
    aggregateName: MyChild
    modulePath: my-context/child
    key: parentId
```

`relationship.traversableInTenantScope: true` declares which relations a `hasTenant: true` read may
cross (one hop, deny by default; see [types-reference.md](types-reference.md)). The generated
`*.field-schema.ts` lists `autoIncrement` properties (`rowId`) as `readOnly` scalars.

A `modulePath` whose target `blueprint/<bc>/<module>.module.yaml` does not exist is an authoring
error: `catalyst generate` fails at its load step, naming the property, the declared `modulePath`,
and the expected file path, before writing anything — a target that exists but has not been
generated yet only prints a `[CROSS-BC RELATION SKIPPED]` warning at generation time.

---

### Front Presentation — `grid-select-element`, `front.displayField`, `front.dialogWidth`, form layout

Three YAML surfaces drive how the generated UI looks. The rules that bite are here; examples,
tables and mechanics are in [front-presentation.md](front-presentation.md).

- **`widget.type: grid-select-element`** plus `relationship` is the whole declaration. The dialog
  columns are the target's standalone columns, the search covers every column the target marks
  `searchable` (relation columns included), there are no per-column filters, and pagination, sort and
  search run on the server (page size 10). A relation without `nullable: false` gets a clear control.
- **`front.displayField`** (aggregate-level, singular) drives the option label AND trigger text of
  every relational widget except `grid-select-multiple-elements` — `select`/`multiple-select`, the
  `search-select` family and `grid-select-element`.
  Identifier (`email`) or `'{code} - {name}'` template; default `name`. A template may read a field
  of a to-one relation (`'{tenant.name} ({tin})'`): the path declares the relation every selector
  loads; one hop, at least one flat placeholder, `traversableInTenantScope: true` on `hasTenant`
  aggregates.
- **`front.dialogWidth`** takes a named token — `sm | md | lg | xl | full`, default `md` — never
  raw CSS. It is inert unless `front.detailMode: dialog`.
- **`front.hideFromNavigation`** (boolean, default `false`): `true` skips the sidebar entry in
  `<bc>.navigation.ts` — for a relation managed from its parent's detail. Generate never removes an
  entry that already exists; delete it by hand.
- **Form layout** — `widget.group` (section), `widget.span` (1–12 on a 12-column grid) and
  `widget.detailSort` (ordinal). ONE global sort drives everything: a group appears where its
  first field appears, and there is no group-level sort key. Give every field a `detailSort`.

⚠️ **Every ROW must close at exactly 12, not the group total.** The generator fills rows left to
right and silently widens the LAST field of a short row — `[4,4]` renders as `[4,8]`, and
`[7,7,10]` sums to 24 yet renders as `[7,7,12]`. No warning is emitted.

⚠️ **Name a group after the concept it holds, never after a field** — `contact`, not `email`.
Group titles share one flat i18n key space with field labels, so a group named like a field
renders its heading with that FIELD's translation, and it reads as correct.

---

### Property Flags — `readOnly` and `createOnly` (client writability)

See [Types & Varchar Standards — Property flags: readOnly and createOnly](types-reference.md#property-flags-readonly-and-createonly)
for the full contract: the three writability states, what each one emits surface by surface
(create/update inputs and DTOs, the generated form, the field schema, the runtime pipeline), what
does NOT belong in `createOnly`, the three hand-written guards that coexist without migrating to
it, the `createOnly` + `upsert` generation-time rule, and the `readOnly` + `nullable: false`
warning.

---

### JSONB Arrays vs Real Relationships (CRITICAL RULE)

**NEVER use `array`/`jsonb` fields to store references to other aggregates unless explicitly justified.**

Decision question — ask it for EVERY multi-value field:

> Does each stored value reference an aggregate with its own identity
> (own table, own lifecycle, own admin screen)?

- **YES** → real `many-to-many` relationship with `pivot` config (canonical example: `permissions` in `blueprint/iam/role.module.yaml`). An `array` of foreign IDs is a hidden relationship: no FK integrity (dangling IDs when the target is deleted), value drift if you denormalize labels, no Query DSL filtering, no reporting joins, and no `grid-select-multiple-elements` widget support.
- **NO** → array/jsonb is legitimate, in exactly four categories:

| # | Category | Rule | Real example |
| - | -------- | ---- | ------------ |
| 1 | Value arrays without identity | Plain strings/enums that reference nothing | `iam/account.tags`, `tools/webhook.events`, `translatedLocales` |
| 2 | Deliberate snapshots | Frozen copy at a point in time; drift is the feature, not a bug | `production-order-position.equipments` |
| 3 | Explicit denormalized caches | Hot-path performance copy; prefix with `d` and name the re-sync owner | `iam/account.dPermissions`, `.dTenants` |
| 4 | Multi-tenancy | `tenantIds` GIN array | `message/inbox.tenantIds` |

**Every exception MUST state its category and sync semantics in the field `description`** (see `production-order-position.equipments`: it explicitly documents "snapshot, NOT auto-synced, reassign to refresh"). A jsonb field holding foreign aggregate IDs with no such justification is a schema defect — refactor it to a pivot.

---

### Cross-Module Consistency

Use the same field names across ALL modules:

```yaml
- name: id        # Not: ID, _id, uuid
- name: createdAt # Not: created, createdDate
- name: updatedAt # Not: updated, modifiedAt
- name: deletedAt # Not: deleted, removedAt
- name: isActive  # Not: active, enabled
```

---

### Index Names (63-char limit) — MANDATORY VALIDATION

PostgreSQL limits index names to **63 characters**. Aurora generates: `{boundedContext}_{module}_{fieldName}` (snake_case).

**Every time you add `index: index` or `index: unique`, calculate the generated index name length.**

```
index_name = snake_case(boundedContextName) + "_" + snake_case(moduleName) + "_" + snake_case(fieldName)
```

**If length > 63 → MUST add `indexName` property with abbreviated name.**

```yaml
- name: administrativeAreaLevel1Id
  type: id
  index: index
  indexName: bpp_partner_addr_admin_area_lvl1_id  # < 63 chars
```

**Abbreviation pattern:** `{BC_abbrev}_{short_module}_{short_field}`

| Bounded Context           | Abbrev |
| ------------------------- | ------ |
| `business-partner-portal` | `bpp`  |
| `common`                  | `cmn`  |

---

## Decision Trees

### What Type Should This Field Be?

```
Is it a UUID identifier? ────YES───> type: id (NO length!)
      │
      NO
      │
Is it true/false? ────YES───> type: boolean (use is*/has*/can* prefix)
      │
      NO
      │
Is it money? ────YES───> type: decimal with decimals: [12, 2]
      │
      NO
      │
Fixed set of options? ────YES───> type: enum with enumOptions
      │
      NO
      │
A credential or secret, masked on read? ────YES───> which one:
      │                                                - compared, never recovered → type: password
      │                                                - looked up by exact value → type: secret
      │                                                - server-side decrypt needed → type: encrypted
      │                                              (see types-reference.md § Masked types)
      NO
      │
Date and time (an instant)? ────YES───> type: dateTime   (timestamp column, timezone-bearing unless `applyTimezone: false`; ISO string on write, raw Postgres text on read; `timestamp` is a numeric epoch — rarely used)
      │
      NO
      │
Calendar day only, no time? ────YES───> type: date   (Postgres `date` column; birthdays, deadlines)
      │
      NO
      │
Short text (< 255 chars)? ────YES───> type: varchar with maxLength
      │
      NO
      │
Long text? ────YES───> type: text
```

### Should I Edit or Just Analyze?

```
User explicitly requested edit? ────YES───> Edit mode
      │
      NO → Analysis mode (generate report)
```

---

## Anti-Patterns to Avoid

| ❌ Don't                                  | ✅ Do                                             |
| ----------------------------------------- | ------------------------------------------------- |
| Skip module description                   | Always add description before aggregateProperties |
| Skip mandatory fields (rowId, timestamps) | Always include rowId, createdAt, updatedAt, deletedAt |
| Use abbreviations (dt, qty, amt)          | Use full words (createdAt, quantity, amount)       |
| Name booleans without prefix (active)     | Use semantic prefix (isActive, hasPermission)     |
| Add `length` to `id` type fields          | Never specify length for id type                  |
| Write "The price" as description          | Explain context: "Retail price in base currency..." |
| Use `float` for money                     | Always use `decimal` with proper scale            |
| Duplicate relationship definitions        | FK side uses `type: id`, inverse uses `type: relationship` |
| Store foreign aggregate IDs in jsonb arrays | Use `many-to-many` + `pivot`; jsonb only for the 4 justified categories |

---

## Resources

- **Aurora Docs**: Check `aurora-cli` skill for regeneration commands
- **Project Structure**: Use `aurora-project-structure` skill to locate YAMLs

## Related Skills

| Skill                      | When to Use Together                                          |
| -------------------------- | ------------------------------------------------------------- |
| `aurora-cli`               | After editing YAML, regenerate with `aurora load back module` |
| `aurora-project-structure` | To locate YAML files in correct directories                   |
| `conventional-commits`     | When committing schema changes                                |
| `aurora-cqrs`              | Understanding how YAML generates commands/queries             |
