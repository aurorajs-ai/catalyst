---
name: catalyst-schema
description: >
  Aurora YAML schema analysis and editing. Validates field names, descriptions,
  types, and module semantics following DDD best practices. Trigger: When
  analyzing or editing *.aurora.yaml files, improving field naming, adding
  descriptions, or validating schema semantics.
license: MIT
metadata:
  author: aurora
  version: '1.2'
  auto_invoke:
    'Analyzing or editing *.aurora.yaml files, schema validation, field
    semantics'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, WebFetch, WebSearch, Task
---

## When to Use

Use this skill when:

- Analyzing `*.aurora.yaml` files for quality and consistency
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

---

## Critical Patterns

### The YAML declares; the framework never infers

Every flag is a decision of the developer for THAT entity only — see the golden rule in the root
`CLAUDE.md` (Philosophy). When analyzing a schema, never propose a flag because a related entity
has it (`hasTenant: true` on a parent says nothing about its children). Point out an apparent
inconsistency and leave the decision to the developer.

### Module Description (REQUIRED)

Every `*.aurora.yaml` must have a `description` property **before** `aggregateProperties:`.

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
the preferred signal of this choice for new fields. Existing schemas do not follow it everywhere: the
`biller` bounded context declares several `*At` properties as `date` (`chargedAt`, `deliveredAt`,
`registeredAt`, `deregisteredAt`, `issuedAt`). Decide the type by the question the field answers,
never by its suffix. What each type then does at runtime — column, wire
shape, handler, form seed, display — is in `types-reference.md` → "How a date value travels".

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
# ✅ child.aurora.yaml - ONLY the FK field
- name: parentId
  type: id
  relationship:
    type: many-to-one
    field: parent
    aggregateName: MyParent
    modulePath: my-context/parent

# ✅ parent.aurora.yaml - ONLY the navigation property
- name: children
  type: relationship
  relationship:
    type: one-to-many
    aggregateName: MyChild
    modulePath: my-context/child
    key: parentId
```

A `modulePath` whose target `cliter/<bc>/<module>.aurora.yaml` does not exist is an authoring
error: `catalyst generate` fails at its load step, naming the property, the declared `modulePath`,
and the expected file path, before writing anything — a target that exists but has not been
generated yet only prints a `[CROSS-BC RELATION SKIPPED]` warning at generation time.

---

### Web Component — `displayFields` (for `grid-select-element`)

When a field uses `webComponent.type: grid-select-element`, define `displayFields` to control
which fields from the related entity are shown in the readonly input.

```yaml
# ✅ CORRECT — displayFields defined
- name: meterId
  type: id
  webComponent:
    type: grid-select-element
    displayFields:
      - model
      - serialNumber
  relationship:
    type: many-to-one
    aggregateName: IsuMeter
    modulePath: isu/meter
    key: id
    field: meter
```

**Rendering rules:**

- 1 field → `selected()?.field1`
- 2+ fields → `selected() ? selected().field1 + ' (' + selected().field2 + ')' : ''`
- Not defined → falls back to `?.name` (backward compatible)

**`displayFields` values MUST be valid field names from the related module.**

---

### Front Config — `front.dialogWidth` (for `front.detailMode: dialog`)

`front.dialogWidth` controls how wide the create/edit dialog opens. It is **only meaningful
when `front.detailMode: dialog`** — in `view` mode (full-route screen) the property is inert,
since the page sizes itself by the layout, not by this token.

```yaml
front:
  detailMode: dialog
  dialogWidth: lg
```

**Named tokens:** `sm | md | lg | xl | full`. Default `md` when unset.

| Token  | Use for                                       |
| ------ | ---------------------------------------------- |
| `sm`   | Very short forms (1–2 fields)                   |
| `md`   | Typical forms — the default                     |
| `lg`   | Dense forms with several fields/sections         |
| `xl`   | Very wide or multi-column forms                  |
| `full` | Near-full-screen dialogs for the heaviest forms |

Choose a larger token up front for forms with more fields that need more room from the start —
don't wait until the dialog feels cramped to size it correctly.

**Why tokens, not raw CSS:** each token declares *intent*, not a pixel value. It maps to a
definite, responsive, viewport-bounded width, so the dialog never resizes with whatever content
happens to be selected inside it. Raw CSS width values are intentionally not accepted — the
generator turns the token into a definite Tailwind width class (mechanics documented in the
`catalyst-cli` skill, not here).

---

### Form Layout — `widget.group`, `widget.span`, `widget.detailSort`

These three properties lay out the fields inside a form section. All three are optional. A module
that declares none renders a flat, single-section form. (`widget.tab` is the container ABOVE
groups; it is not covered here.)

| Property     | Type    | Range      | Meaning                                                                                                                                      |
| ------------ | ------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `group`      | string  | non-empty  | The section this field belongs to. Fields that share a group render together under one `<h4>` title. Every group but the first is preceded by a separator. |
| `span`       | integer | 1–12       | Width of the field on the form's 12-column grid. An out-of-range value is clamped at codegen time with a `console.warn`. Unset → a width picked by field type. |
| `detailSort` | number  | ≥ 1        | Ordinal position of the field in the form, ascending. Unset sorts last. The sort is stable, so YAML declaration order breaks ties.            |

```yaml
# ✅ CORRECT — cliter/biller/customer.aurora.yaml
- name: code
  type: varchar
  widget:
    group: identification
    detailSort: 1
    span: 2
- name: name
  type: varchar
  widget:
    group: identification
    detailSort: 2
    span: 4
- name: surname
  type: varchar
  widget:
    group: identification
    detailSort: 3
    span: 4
- name: taxId
  type: varchar
  widget:
    group: identification
    detailSort: 4
    span: 2
```

**One sort drives everything.** `detailSort` orders the flat list of all visible form fields,
globally across the module — it knows nothing about groups. The form template then buckets that
already-sorted list by `group`. So both the order of fields inside a group AND the order of the
groups on screen are side effects of this single sort: a group appears where its first field
appears. There is no group-level sort key.

`group` is independent of `detailSort`: grouping works with neither declared. Give every field
an explicit `detailSort` anyway, because that is what makes the group order deterministic and
readable instead of an accident of YAML order.

#### The auto-expand rule — one row must close at exactly 12

The generator never leaves a short row. It walks a group's spans left to right, filling rows of
12 columns. A field that does not fit starts a new row. **If the last row is still short when the
fields run out, the LAST field of the group is widened to fill it.**

Widening is silent. You get no warning, and the field you carefully declared as `span: 4` renders
at 8.

⚠️ **The rule is per ROW, not per group total.** A group whose spans add up to a multiple of 12
is NOT automatically safe:

| Spans in a group | Sum | Renders as   | Why                                                            |
| ---------------- | --- | ------------ | -------------------------------------------------------------- |
| `[2,4,4,2]`      | 12  | `[2,4,4,2]`  | one full row                                                    |
| `[5,3,4]`        | 12  | `[5,3,4]`    | one full row                                                    |
| `[7,7,10]`       | 24  | `[7,7,12]`   | 7+7=14 overflows, so each field opens its own row; the last row holds 10 and is widened |
| `[8,8,8]`        | 24  | `[8,8,12]`   | same — three rows of one field each                            |
| `[4,4]`          | 8   | `[4,8]`      | single short row                                                |

To keep your declared widths, read the spans in order and check that **every row you form closes
at exactly 12**. Sum-of-the-group arithmetic is a trap.

This pass runs once per container, and a group is a container. Groups therefore never interfere
with each other: a short last row in `identification` widens a field in `identification` only.

#### The group title is an i18n key

The template renders the title as `t('<bc-kebab>.<module-kebab>.<PascalCase(group)>')`. So
`group: identification` in the `biller` BC's `customer` module resolves
`biller.customer.Identification`.

`catalyst generate` seeds that key with a PascalCase default, add-if-missing — an already
translated value is never touched.

**Group titles share ONE flat key space** with field labels, enum options and the module's own
keys (`Title`, `<Singular>Details`, `No<Plural>Found`). The generator seeds group titles LAST, so
add-if-missing always finds the rightful owner of a name already in place. A group therefore never
takes a key away from anything.

⚠️ **That protects the data, not your screen.** A group named after a field renders its `<h4>`
with that FIELD's translation: declare a field `address` and a group `address`, and the section
heading shows whatever `Address` was translated to. It reads as correct, so nobody investigates.
The generator emits a `console.warn` for exactly this case — read it.

**Name a group after the concept it holds, not after one of its fields** — `contact`, not
`email`. The module's own key names deserve the same care: a group called `title` renders its
heading with the list page's title text.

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

- **YES** → real `many-to-many` relationship with `pivot` config (canonical example: `permissions` in `cliter/iam/role.aurora.yaml`). An `array` of foreign IDs is a hidden relationship: no FK integrity (dangling IDs when the target is deleted), value drift if you denormalize labels, no Query DSL filtering, no reporting joins, and no `grid-select-multiple-elements` widget support.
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
| `production-planning`     | `pp`   |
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
