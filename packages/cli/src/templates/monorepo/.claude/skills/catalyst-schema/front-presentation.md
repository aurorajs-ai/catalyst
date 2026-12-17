# Front Presentation — How the YAML Drives the UI

## Relation widget — `grid-select-element` (server-paginated picker)

`widget.type: grid-select-element` plus `relationship` is the whole declaration; it takes no extra key.

```yaml
- name: meterId
  type: id
  widget:
    type: grid-select-element
  relationship:
    type: many-to-one
    aggregateName: IsuMeter
    modulePath: isu/meter
    key: id
    field: meter
```

**Rendering rules:**

- The trigger label is the target's `front.displayField` (identifier or template, below), taken from the
  record's linked entity or, after a pick, from the picked row.
- The dialog columns are the target's standalone columns. No per-column filters.
- The search box covers every column the target marks `searchable`, relation columns included.
- Page size is 10; pagination, sort and search run on the server. The first page is requested when the
  dialog opens.
- A relation that does not declare `nullable: false` gets a clear control (`showClear`).
- On a `hasTenant: true` consumer the picker relation needs `relationship.traversableInTenantScope: true`,
  because the record query names it in `constraint.relations` and the backend rejects an undeclared
  relation with a 400.

---

## Aggregate — `front.displayField` (for `select`, `multiple-select`, and the `search-select` family)

`front.displayField`, declared on the TARGET aggregate, controls the label the six select-type
widgets below show for one of its rows — both the option list and the trigger/summary text.
`grid-select-element` reads it for its trigger label (see above); `grid-select-multiple-elements` does
not. Two shapes:

- **Identifier** — a bare field name (`name`, `email`). Unset defaults to `name`.
- **Template** — an interpolation pattern with one or more `{<field>}` placeholders
  (`'{code} - {name}'`, `'{name} ({reference})'`). Text outside a placeholder, including a
  separator, is emitted verbatim. A `null`/`undefined` field expands to an empty string.

```yaml
# blueprint/<bc>/<module>.module.yaml
front:
  displayField: '{name} ({reference})'
```

### Relation path placeholder — `{<relation>.<field>}`

A template may read a field of a to-one relation of the target:

```yaml
# blueprint/business-partner-portal/business-partner.module.yaml
front:
  displayField: '{tenant.name} ({tin})'
```

The path IS the declaration: every selector labelled with this display field loads `<relation>`.
The generator derives the query-DSL `relations` node (`{ tenant: true }`) from the dotted paths and
sends it on every option load: the resolver option query of sync and async widgets, the async
search lists (search and load-more pages) and the relation filter source of the list (search,
load-more and by-id lookup). A selector that labels its selected value from the record
(`async-search-select`, `grid-select-element`, and a many-to-many `multiple-search-select` /
`async-multiple-search-select`) gets that value reloaded from the target by id with the same
relations, through the same loader as its options, when the record opens (detail and translation
guide in view mode; in dialog mode the edit reloads the many-to-many ones and the
`grid-select-element` one): one extra request per such selector. The reload changes labels, never the
linked ids. `ToOptionsPipe`, `itemLabelOf` and the filter chips expand the path from the nested
object; a null relation renders an empty segment.

Rules, all validated by `catalyst generate` at schema load, before any file is written:

- Exactly two segments (`<relation>.<field>`). A longer path stays literal text.
- `<relation>` is a to-one relation of the aggregate: a `many-to-one` (named by
  `relationship.field`) or a `one-to-one` (`relationship.field` on the FK side, the property name on
  the navigation side). A to-many relation fails generation.
- The template holds at least one flat placeholder (`{tin}` above).
- On an aggregate with `hasTenant: true`, the relation declares
  `relationship.traversableInTenantScope: true`; the generator never adds it. Without tenant scope
  no flag is needed.

Single-field consumers (the FK list column accessor and id, the delete toast, the free-text search
column, the embedded-i18n detection) use the FIRST FLAT placeholder (`tin` above) and ignore relation
paths: the list does not load the relation. A flat-only template generates exactly the same output as
without relation paths.

Out of scope: searching options by the related field (works only through a visible FK column of the
target), paths of two or more hops, to-many
relations in a label, and the target's own list columns rendering the dotted label.

Honored in both the form (`__module_name__-form.component.ts`) and the embedded-dialog form
(`__module_name__-form-embed.component.ts`):

- **`multiple-select`** (Spartan `<hlm-select-multiple>`) — the option list is a static Angular
  interpolation of the resolved template, generated at codegen time (`{{ option.name }} ({{ option.reference }})`
  for `'{name} ({reference})'`): each placeholder becomes its own `{{ option.<field> }}` binding, so
  Angular's strict template type-checking (`strictTemplates`) catches a field that does not exist on
  the target aggregate at compile time. The `[itemToString]` trigger label is `itemLabelOf(options, template)`
  from `@aurora/lib`, given the SAME resolved template — both render identical text for the same
  target.
- **`select` (`<au-select>`) / `search-select` / `multiple-search-select` / `async-search-select` /
  `async-multiple-search-select`** — `ToOptionsPipe`, bound at `[options]`, given the same resolved
  template. A field that does not exist on the target is not caught at compile time: its placeholder
  renders empty at runtime. The two multi variants
  also bind it at `[selected]` (`initial()?.<relation> | toOptions:'<template>'`, many-to-many only),
  so the labels of ids already in the record show even when the options do not contain them.

Both `templateToAngularInterpolation` (`packages/cli/src/generator/domain/display-field.ts`, generator
side) and `expandDisplayFieldTemplate` (`@aurora/lib`, runtime side, shared by `ToOptionsPipe` and
`itemLabelOf`) parse the same `{<field>}` / `{<relation>.<field>}` placeholder grammar. On the `multiple-select`
path only, a literal `{`, `}`, or `@` outside a placeholder fails generation with an error that names
the offending template — Angular would otherwise parse it as an interpolation or a control-flow
block. `select` and the `search-select` family pass the template to `ToOptionsPipe` as a string and
run no such check.

---

## Front Config — `front.hideFromNavigation`

```yaml
front:
  hideFromNavigation: true
```

Boolean, default `false`. When `true`, `catalyst generate` adds no sidebar entry for the module to
`<bc>.navigation.ts` (routes are still generated). Use it for a relation managed from its parent's
detail screen. An entry already in the file is left untouched — remove it by hand.

---

## Front Config — `front.dialogWidth` (for `front.detailMode: dialog`)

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

## Form Layout — `widget.group`, `widget.span`, `widget.detailSort`

These three properties lay out the fields inside a form section. All three are optional. A module
that declares none renders a flat, single-section form. (`widget.tab` is the container ABOVE
groups; see "Form tabs — `widget.tab`" below.)

| Property     | Type    | Range      | Meaning                                                                                                                                      |
| ------------ | ------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `group`      | string  | non-empty  | The section this field belongs to. Fields that share a group render together under one `<h4>` title. Every group but the first is preceded by a separator. |
| `span`       | integer | 1–12       | Width of the field on the form's 12-column grid. An out-of-range value is clamped at codegen time with a `console.warn`. Unset → a width picked by field type. |
| `detailSort` | number  | ≥ 1        | Ordinal position of the field in the form, ascending. Unset sorts last. The sort is stable, so YAML declaration order breaks ties.            |

```yaml
# ✅ CORRECT — blueprint/<bounded-context>/customer.module.yaml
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

### The auto-expand rule — one row must close at exactly 12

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

### The group title is an i18n key

The template renders the title as `t('<bc-kebab>.<module-kebab>.<PascalCase(group)>')`. So
`group: identification` in the `partner` BC's `customer` module resolves
`partner.customer.Identification`.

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

## Form tabs — `widget.tab`

`widget.tab` puts a property in a tab of the detail form's tab strip. The value is the tab id
(`detail`, `contacts`). View mode only: with `front.detailMode: dialog` tabs are ignored (the
generator warns). Two kinds of tab exist, decided by what the tab holds.

**Field tabs.** Fields that share a `tab` render in the same panel, each panel its own card.

**Relation tabs.** A `grid-elements-manager` or `grid-select-multiple-elements` relation with
`widget.tab` renders its section card INSIDE that tab, beside the tabs of plain fields. Without
`widget.tab` the relation stays a card below the form, as always.

```yaml
# ✅ CORRECT — a fields tab and two relation tabs
- name: name
  type: varchar
  widget: { tab: detail, detailSort: 1 }
- name: contacts
  type: relationship
  relationship: { type: one-to-many, aggregateName: IamContact, modulePath: iam/contact, field: '' }
  widget: { type: grid-elements-manager, tab: contacts, detailSort: 2 }
- name: members
  type: relationship
  relationship: { type: many-to-many, singularName: member, aggregateName: IamMember, modulePath: iam/member, pivot: { ... } }
  widget: { type: grid-select-multiple-elements, tab: members, detailSort: 3 }
```

Rules:

- **Order.** Tabs appear in order of first appearance after the `detailSort` sort (the same single
  sort that orders fields). A relation tab is ordered by its relation's `detailSort`.
- **Label.** The i18n key is `<bc>.<mod>.<TabPascal>` (tab `contacts` → `iam.<mod>.Contacts`),
  for field tabs and relation tabs alike. Each fields tab also renders the description key
  `<bc>.<mod>.<TabPascal>Description` under its title (a relation-only tab renders none), so define
  both in the module translations.
- **Create mode.** Relation tabs (trigger and panel) render only when editing an existing record:
  a relation section needs the parent id. In create mode only the field tabs show.
- **Opening tab.** The form opens on the first tab that has fields, even when a relation tab sorts
  before it.
- **A relation tab holds only relations.** A tab that mixes fields and a relation fails
  generation (`[widget.tab ERROR]`, before any file is written). Give each relation section its own
  tab id.
- **Every form field needs a tab once any tab exists.** The tabbed form draws fields grouped per
  tab, so a field with no `widget.tab` (or one naming no declared tab) renders no control. Put
  `widget.tab` on every field of a tabbed module.
- **Errors.** Only field tabs show the validation badge; a relation tab has no fields to validate.
- **Embedded forms.** `form-embed` (the form inside a parent's embedded list dialog) ignores
  relation tabs entirely: relation sections have no shell there.

---

## Field help — `widget.hint`

`widget.hint` adds an info icon beside the field label. Hovering or keyboard-focusing it opens a
tooltip with the help text and, if declared, an example line. It applies to every labelled form
field (scalars, enums, booleans and the relationship selects), standalone form and dialog form
alike, and works with no `widget.type`.

```yaml
# ✅ CORRECT — blueprint/sap-integration/sap-pull-source.module.yaml
- name: service
  type: varchar
  nullable: false
  widget:
    hint:
      text: SAP OData service that exposes the data.
      example: API_BUSINESS_PARTNER
- name: isActive
  type: boolean
  nullable: false
  widget:
    hint:
      text: Enables the periodic extraction.
```

| Key       | Required | Meaning                                                              |
| --------- | -------- | -------------------------------------------------------------------- |
| `text`    | yes      | The help text. Non-empty.                                            |
| `example` | no       | An example value, shown as an extra `Example: …` line. Non-empty.    |

The form references only translation keys, never the YAML text. The keys derive from the field
name: `<Field>Hint`, `<Field>Example`, and one module-level `Example` label (seeded when at least
one field of the module declares an `example`), all under `t('<bc-kebab>.<module-kebab>.<key>')`.
Two fields never share a key.

**The YAML text is a seed.** `catalyst generate` writes `text` and `example` into
`frontend/public/i18n/<bc>/{en,es}.json`, add-if-missing, verbatim in both languages. After the
first run the JSON owns the translation: translate the Spanish value by hand, and know that editing
the YAML text later does NOT change a key that already exists.

A hint on a field the form does not render (`widget.isDetailHidden: true`) emits nothing in the
form. The trigger is a sibling of the label, never inside it, because a click inside a label
activates its control (it would toggle a boolean switch).

**The property `description` and `example` never become a hint.** `description` feeds the API
documentation and every module already writes one, so reusing it would grow a tooltip on every form
nobody asked for. The YAML declares; the generator does not infer.

---

## String lists — `widget.type: dialog-string-list` and `inline-string-list`

Both widgets edit a free-text `string[]` through the `au-string-list` control (search, add one or
many, remove). They are valid **only** on `type: array` with `arrayOptions.type: varchar`:

```yaml
# ✅ CORRECT — blueprint/o-auth/client.module.yaml
- name: redirectUris
  type: array
  arrayOptions:
    type: varchar
  widget:
    type: dialog-string-list
```

Declare them on anything else (a scalar `varchar`, an enum array) and generation aborts before a
single file is written, naming the property:

```text
[string-list ERROR] o-auth/client.redirectUris declares widget.type: 'dialog-string-list' but is
type: 'varchar'. This widget requires type: array with arrayOptions.type: varchar.
```

A `varchar[]` with **no** widget keeps rendering nothing in the form, as before.

| Widget                | Renders                                                              | Pick it when                                                                    |
| --------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `dialog-string-list`  | A one-line summary ("26 items in the list") that opens a dialog      | The place is dense, or the form is already inside a dialog (`front.detailMode: dialog`) |
| `inline-string-list`  | A collapsible panel inside the form; every change is applied at once | The detail page has vertical room for a list of up to ~320px                    |

**When the options are a given closed set, do not use these.** A `string[]` the user picks from a
known list is a `select` / `multiple-select` over an enum array, or `multiple-search-select`
for related records. The string-list widgets are for values the user types.

What the YAML does **not** control: `sortable`, `alphabetical`, `insertPosition`, `bulkAdd`,
`separators` and `validator` have no YAML keys, so a generated field uses the defaults (stored in
insertion order, new values at the end, bulk add on). A hand-written consumer sets them on
`<au-string-list>`. The texts come from the root `StringList.*` i18n keys.

---

## Hide a property from the list — `widget.isListHidden`

`widget.isListHidden: true` drops the property from the generated list columns: no column, and for
a relation no `relation: { association }` column entry, so the list does not eager-load it for
display. A many-to-many with a select widget (any type except `grid-select-multiple-elements`) is
still eager-loaded by the list query in every detail mode: the list template adds every such
many-to-many to its relations whatever `isListHidden` says. Detail and form are unaffected
(`widget.isDetailHidden` is the counterpart for those).

Use it on a to-many relation whose rows are many (each list row would carry the whole set), or on
any field not worth a list column.

```yaml
- name: businessPartners
  type: relationship
  widget: { type: grid-select-multiple-elements, tab: businessPartners, isListHidden: true }
```

---

## List filters — which YAML type gets which filter

Every list column the generator emits declares `filterable: true` plus a `filter: { type: … }`, or
neither. The mapping is fixed by `getColumnFilterType` (`packages/cli/src/generator/domain/property-filters.ts`)
for scalar properties and by the columns template (`__module_name__.columns.ts.eta`) for relations. The
YAML declares nothing here: there is no `filterable` or `filter` key to set, so the type of the property
decides.

| YAML property                                              | Filter type | Control                      |
| ---------------------------------------------------------- | ----------- | ---------------------------- |
| `varchar`, `char`, `text`                                  | `text`      | text input                   |
| `int`, `smallint`, `bigint`, `decimal`, `float`            | `number`    | number input or range        |
| `date`                                                     | `date`      | date range                   |
| `dateTime`                                                 | `dateTime`  | date-time range              |
| `boolean`                                                  | `boolean`   | Yes / No select              |
| `enum`                                                     | `enum`      | multi-select of the options  |
| `array` with `arrayOptions.type: enum`                     | `enumArray` | multi-select of the options  |
| `array` with `arrayOptions.type: varchar`                  | `textArray` | text input                   |
| embedded-i18n `varchar` (the `<field>I18nSearchText` column) | `text`    | text input                   |
| many-to-one, and one-to-one that owns the FK (`field` set) | `relation`  | search-select over the target |
| one-to-one navigation (no `field`, no `widget`), many-to-many | `text` only when the target's display field is text-shaped; otherwise not filterable | text input |
| `json`, `jsonb`, `blob`, `timestamp`                       | not filterable | —                         |
| `array` of anything but `enum` or `varchar` (for example `id`) | not filterable | —                     |
| `id` (not an FK relation), `password`, `secret`, `encrypted` | no column at all | —                      |

The `@aurora` data-table also has an `id` filter type (uuid pasted as text, `equals` only). The generator never emits it: it exists for hand-written columns, see `catalyst-data-table-management`.

Details that bite:

- **A relation column filters by the FK, whatever the display field is.** It is always filterable;
  `searchable` (the free-text box) is still gated on a text-shaped display field. The list component
  gets one `useRelationFilterSource` per such column, keyed by the column id, using the target's
  `front.displayField` as the label template.
- **hasOne and many-to-many keep the text gate.** Their column reads the target's display field through
  a nested path; a non-text display field has no free-text operator, so the column is neither searchable
  nor filterable.
- **An enum filter needs no extra YAML.** The options come from `enumOptions` and the labels from the
  same `<bc>.<module>.<PropPascal>` i18n keys the enum cell uses.
- **Runtime behavior** (operators per type, the filter tree, the URL form) is in the
  `catalyst-data-table-management` skill (frontend), not here.
