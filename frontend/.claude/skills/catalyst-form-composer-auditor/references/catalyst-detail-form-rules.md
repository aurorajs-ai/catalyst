# Aurora Catalyst — Form Composition Rules

This document is the **authoritative rule set** for composing and auditing detail/form components in
Aurora Catalyst projects. It is self-contained — the skill does not depend on any external file to
operate.

> **Historical note**: these rules were originally synthesized from the Aurora Catalyst CLI PRD
> ("Frontend Detail/Form Component Code Generation"). This document IS the source of truth from the
> skill's perspective. If the original PRD evolves, the update must be reflected here.

---

## 1. Detail Modes

A form renders in one of two modes, declared at the module level:

```yaml
front:
  detailMode: 'dialog' | 'view'   # default: 'view'
  outlineIcon: mat_outline:tag
  solidIcon: mat_solid:tag
```

|                       | Dialog Mode                                                                                                                          | View Mode                                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Container**         | `HlmDialog` overlay on list                                                                                                          | `hlmCard` on dedicated route                                                                                                                                                                |
| **Grid**              | uniform `grid-cols-1 md:grid-cols-12` — SAME class as view mode                                                                      | uniform `grid-cols-1 md:grid-cols-12`                                                                                                                                                       |
| **Width**             | `front.dialogWidth` token (`sm`/`md`/`lg`/`xl`/`full`, default `md`), resolved by `getDialogWidthClass` — independent of field count | `cardMaxWidth`: `max-w-lg` (≤5 fields), `max-w-3xl` (≤10), full otherwise — non-tabbed forms only; a tabbed view form gives every tab panel a plain `<section hlmCard>` with no width class |
| **Tabs support**      | **No** (space too limited)                                                                                                           | **Yes**, via `hlm-tabs`                                                                                                                                                                     |
| **Sections (groups)** | Yes                                                                                                                                  | Yes                                                                                                                                                                                         |
| **Shareable URL**     | Via query param (`?action=edit&id=uuid`)                                                                                             | Via route (`/tag/edit/:id`)                                                                                                                                                                 |
| **List context**      | Visible behind the dialog                                                                                                            | Lost (navigated away)                                                                                                                                                                       |

**Rule**: `widget.tab` is **ignored** in dialog mode. If a schema has tabs but the detail mode is
`dialog`, that is a PRD violation — flag it.

---

## 2. Module-Level Fields (under `front`)

| Field               | Type                 | Default  | Description                                               |
| ------------------- | -------------------- | -------- | --------------------------------------------------------- |
| `front.detailMode`  | `'dialog' \| 'view'` | `'view'` | Render as full page (view) or dialog overlay              |
| `front.outlineIcon` | `string`             | —        | Icon identifier (e.g., `mat_outline:tag`) used in headers |
| `front.solidIcon`   | `string`             | —        | Solid variant of the icon                                 |

---

## 3. Property-Level Fields (under `widget`)

| Field                   | Type      | Default    | Description                                                                                                                                                                                      |
| ----------------------- | --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `widget.tab`            | `string`  | —          | Tab identifier. Fields sharing `tab` render in the same tab panel. **View mode only.**                                                                                                           |
| `widget.group`          | `string`  | —          | Section identifier. Fields sharing `group` render under a common section title with visual separator. **Both modes.**                                                                            |
| `widget.detailSort`     | `number`  | `Infinity` | Ordering within the group (ascending)                                                                                                                                                            |
| `widget.isDetailHidden` | `boolean` | `false`    | Hides the field from the detail form                                                                                                                                                             |
| `widget.type`           | `string`  | —          | Component selector for relationship fields (`select`, `multiple-select`, `grid-select-element`, etc.)                                                                                            |
| `widget.span`           | `number`  | —          | Explicit column span override in `[1, 12]`, honored by `resolveFieldSpan`. Out-of-range values are clamped with a `console.warn`. Unset → `getDefaultSpan`'s type-based default (see Section 6). |

Example:

```yaml
aggregateProperties:
  - name: name
    type: varchar
    maxLength: 64
    widget:
      tab: 'personal-data'
      group: 'general'
      detailSort: 1
  - name: password
    type: password
    widget:
      tab: 'security'
      group: 'credentials'
      detailSort: 1
```

---

## 4. Dispatch Logic (2 Levels)

Each field is dispatched to exactly one partial:

```
for property in getFormDetailFieldsProperties(aggregateProperties):
  if property.widget?.type exists:
    -> partials/relationships/{widget.type}-field
  else if property.type is a known field type:
    -> partials/fields/{property.type}-field
```

The `widget.type` acts as the **component selector** — declaring which UI component handles each
relationship. The dispatch is **deterministic**: the same input always produces the same partial
selection.

---

## 5. Field Organization: `tab` and `group`

Two optional organizers:

- **`tab`**: container for a set of fields, or for relation sections (see "Relation sections in
  tabs" below). Only applies in **view mode**.
- **`group`**: section within a tab (or within the form if no tabs). Renders a section title +
  visual separator. Applies in **both modes**.

### Rendering hierarchy

```
Has any field with `tab`?
  YES → <hlm-tabs>
          for each unique tab (in order of first field appearance):
            <hlm-tabs-content>
              Has any field in this tab with `group`?
                YES → for each unique group: <section + title> + <separator>
                      fields in this group, sorted by detailSort
                NO  → fields in this tab, flat, sorted by detailSort
  NO  → Has any field with `group`?
          YES → for each unique group: <section + title> + <separator>
                fields in this group, sorted by detailSort
          NO  → fields flat, sorted by detailSort
```

### Generated HTML — tabs + groups (view mode)

The `hlm-tabs` block is the outer element and the `<form>` wraps ONLY the field panels (relation
panels sit after it, outside the form). A tab panel is `<section hlmCard>` with no width class (no
`cardMaxWidth` in the tabbed frame), and its grid is the same `FORM_GRID_CLASS` as everywhere else:

```html
<div
  [tab]="activeTab()"
  hlmTabs
  (tabActivated)="activeTab.set($event)"
>
  <hlm-tabs-list class="w-full">
    <button
      type="button"
      hlmTabsTrigger="personal-data"
    >
      Personal Data
    </button>
    <button
      type="button"
      hlmTabsTrigger="password-change"
    >
      Password
    </button>
  </hlm-tabs-list>

  <form
    id="..."
    novalidate
    (submit)="..."
  >
    <div hlmTabsContent="personal-data">
      <section hlmCard>
        <div hlmCardHeader>
          <h3 hlmCardTitle>Personal Data</h3>
          <p hlmCardDescription>Personal Data description</p>
        </div>
        <div hlmCardContent>
          <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
            <!-- name, email fields, each with its own col-span-12 md:col-span-N -->
          </div>
        </div>
      </section>
    </div>

    <div hlmTabsContent="password-change">
      <!-- same section/card/grid shape for password fields -->
    </div>
  </form>
</div>
```

### Relation sections in tabs

A `grid-elements-manager` or `grid-select-multiple-elements` property with `widget.tab` renders its
section card inside that tab. The form component declares a trigger and a panel for the relation
tab (edit mode only) with a projection slot; the detail shell projects the card into it:

```html
  <!-- after </form>, still inside hlmTabs -->
  @if (mode() === 'edit') {
    <div hlmTabsContent="contacts">
      <ng-content select="[auFormTab=contacts]" />
    </div>
  }
```

Audit rules: a relation tab holds ONLY relation sections (a tab that mixes fields and a relation
makes the generator warn, and the relation stays below the form); a relation tab has no error
badge; the form opens on the first tab that has fields; order and label follow the field-tab rules
(`detailSort`, first appearance, `<bc>.<mod>.<TabPascal>`). A relation without `widget.tab` is a
card below the form, unchanged.

### Generated HTML — groups only (dialog mode or view without tabs)

The `<form>` element itself carries `FORM_GRID_CLASS` — no wrapping `<div>` is needed here because
there is no per-tab card boundary:

```html
<form
  id="..."
  class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
  novalidate
  (submit)="..."
>
  <!-- Section: general -->
  <h4 class="col-span-full text-sm font-semibold">General</h4>
  <!-- fields with group: 'general', each with its own col-span-12 md:col-span-N -->

  <hlm-field-separator class="col-span-full" />

  <!-- Section: config -->
  <h4 class="col-span-full text-sm font-semibold">Config</h4>
  <!-- fields with group: 'config' -->
</form>
```

---

## 6. Grid & Column Span (SPEC-14)

The generator uses ONE uniform 12-column grid — it does not adapt to `front.detailMode` or to the
visible field count. The constant lives in `form-body.eta` and is applied identically to the whole
form, to every `widget.group` block, and to every `widget.tab` panel:

```typescript
const FORM_GRID_CLASS = 'grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5';
```

`grid-cols-1` is the mobile fallback (every field full-width below the `md` breakpoint); at `md` and
above the grid is 12 columns and each field's own span decides its width.

### Per-field span (`getDefaultSpan` / `resolveFieldSpan`)

Implementation: `packages/cli/src/generator/domain/property-width.ts`.

```typescript
export function resolveFieldSpan(property: Property): number {
  const explicit = property.widget?.span;
  if (typeof explicit === 'number') {
    // out-of-range values are clamped to [1, 12] with a console.warn
    return Math.max(1, Math.min(12, explicit));
  }
  return getDefaultSpan(property);
}
```

`getDefaultSpan` checks the widget type FIRST — only these four relational widgets override the
underlying primitive type; every other widget (`search-select`, `multiple-search-select`,
`async-multiple-search-select`, `color-picker`, …) falls through to the type table below:

| `widget.type`                   | Span |
| ------------------------------- | ---- |
| `grid-select-element`           | 12   |
| `grid-select-multiple-elements` | 12   |
| `async-search-select`           | 6    |
| `select`, `multiple-select`     | 4    |

Type table (no widget override, or a widget not in the table above):

| `property.type`                                              | Span                                                                                                                                                     |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `array` (`arrayOptions.type === 'enum'`)                     | 4 if >5 options, else 3                                                                                                                                  |
| `array` (any other `arrayOptions.type`)                      | 12                                                                                                                                                       |
| `bigint`, `decimal`, `float`, `int`, `smallint`, `timestamp` | 4                                                                                                                                                        |
| `boolean`, `date`, `dateTime`                                | 3                                                                                                                                                        |
| `char`, `secret`, `varchar`                                  | `maxLength`/`length` undefined or >80 → 12; ≤30 → 4; else (31–80) → 6                                                                                    |
| `enum`                                                       | 4 if >5 options, else 3                                                                                                                                  |
| `id`                                                         | 4 (defensive default — a bare `id` without a widget never actually reaches the template, filtered out upstream by `form-body.eta`'s `isRenderableField`) |
| `password`                                                   | 6                                                                                                                                                        |
| `text`                                                       | 12                                                                                                                                                       |
| anything else                                                | 12                                                                                                                                                       |

Note what this table does NOT do, compared to a naive proportional model: numeric types
(`int`/`bigint`/`decimal`/`float`/`timestamp`) get a FIXED span of 4 regardless of `maxLength` or
`decimals` — only `char`/`secret`/`varchar` scale with declared length.

The resolved number becomes `col-span-12 md:col-span-{{ span }}` on `<hlm-field>`. Partials never
compute a span themselves — `form-body.eta` resolves it once per field and passes the finished class
string down through `fieldCtx(property, colSpan)`.

## 7. Auto-Expand and View-Mode Card Width

### Auto-expand (`applyAutoExpand`)

Column spans rarely divide 12 evenly, so a container's last row can end up short — a lone 4-span
field alone in its row, wasting 8 columns. `form-body.eta` closes that gap with one call per
rendering container:

```typescript
const spans = fields.map((p) => it.width.resolveFieldSpan(p));
const expanded = it.width.applyAutoExpand(spans);
```

A "container" is one group's field list — the `NO_GROUP` pseudo-group covering every ungrouped field
counts as a single container, and inside a tab, each of THAT tab's groups is its own container (the
call happens once per `[groupKey, fields]` pair, whether or not tabs are in play). `applyAutoExpand`
walks the spans left-to-right accumulating a running row total, wraps to a fresh row on overflow,
and — if the final row does not sum to exactly 12 — expands the LAST field of the container to
absorb the remainder. Rows that already sum to exactly 12 are left untouched. It is pure:
same-length array in, same-length array out.

Worked example — three fields with spans `[4, 4, 6]` in one container: row 1 fills to 8 with the
first two fields (room for 4 more, but the next field is 6 → overflow → wrap); row 2 starts fresh
with the 6-span field alone, incomplete (6 of 12) → the LAST field's span is expanded from 6 to 12.
Result: `[4, 4, 12]`.

### View-mode card max-width (`cardMaxWidth`)

Independent of the grid/span system above — a different mechanism, do not conflate the two.
`view-frame.eta` (the NON-tabbed view-mode frame only) sizes the card that wraps the whole form
based on the visible field count:

```typescript
const formFieldCount = it.filters.getFormDetailFieldsProperties(
  it.schema.aggregateProperties,
).length;
const cardMaxWidth = formFieldCount <= 5 ? 'max-w-lg' : formFieldCount <= 10 ? 'max-w-3xl' : '';
```

| Visible fields | Card class                  |
| -------------- | --------------------------- |
| ≤5             | `max-w-lg`                  |
| 6–10           | `max-w-3xl`                 |
| >10            | (none emitted — full width) |

This does NOT apply when the form uses tabs (`view-frame-tabbed.eta` renders every tab panel as a
plain `<section hlmCard>`, no width class) or when `front.detailMode: 'dialog'` (dialog width comes
from the unrelated `front.dialogWidth` token — see Section 1).

---

## 8. Field Partial Contract

Every field partial follows the same structure:

```html
<hlm-field class="{{ colSpan }}">
  <label hlmFieldLabel>{{ label }}</label>
  <CONTROL
    formControlName="{{ fieldName }}"
    ...
  />
  <hlm-field-error>{{ signalForm.get('fieldName')?.errors | validationMessage }}</hlm-field-error>
</hlm-field>
```

The label authors no `for`. `CONTROL` registers itself as the ancestor `<hlm-field>`'s
`BrnLabelable`, and `BrnField` resolves the label's `for` from that registration — an authored `for`
would win over that resolution (template bindings beat directive host bindings) and could then
silently disagree with the id the control actually renders.

Rules:

- Each partial is self-contained — no cross-dependencies between partials
- Consistent interface — read one partial, understand them all
- Discoverable — `widget.type: 'select'` maps to `select-field` partial
- Extensible — copy an existing partial as starting point for a new type

---

## 9. Field Type → Spartan Component Mapping

### Basic fields (Phase 1)

| YAML Type                   | Spartan Control   | HTML                                         | Validators                        |
| --------------------------- | ----------------- | -------------------------------------------- | --------------------------------- |
| `varchar`                   | `hlmInput`        | `<input hlmInput>`                           | required?, maxLength?, minLength? |
| `char`                      | `hlmInput`        | `<input hlmInput>`                           | required?, maxLength (= length)   |
| `text`                      | `hlmTextarea`     | `<textarea hlmTextarea>`                     | required?, maxLength?             |
| `int`, `smallint`, `bigint` | `hlmInput`        | `<input hlmInput type="number">`             | required?                         |
| `decimal`                   | `hlmInput`        | `<input hlmInput type="number" step="...">`  | required?                         |
| `float`                     | `hlmInput`        | `<input hlmInput type="number" step="0.01">` | required?                         |
| `boolean`                   | `hlm-switch`      | `<hlm-switch>`                               | —                                 |
| `enum`                      | `hlm-select`      | `<brn-select>` + `<hlm-option>`              | required?                         |
| `enum` (array)              | `hlm-select`      | `<brn-select multiple>`                      | —                                 |
| `password`                  | `hlmInput`        | `<input hlmInput type="password">`           | required?, maxLength?             |
| `date`                      | `hlm-date-picker` | Spartan date-picker (calendar + popover)     | required?                         |
| `timestamp`                 | `hlm-date-picker` | Spartan date-picker (calendar + popover)     | required?                         |

`decimal`'s `step` is `10^-scale`, derived from the YAML's `decimals: [precision, scale]` — e.g.
`decimals: [9, 7]` → `step="0.0000001"`, `decimals: [12, 2]` → `step="0.01"`. No `decimals`
declared → `step="0.01"` (a fixed fallback; the column has no declared scale). `float` always uses `step="0.01"`, regardless of
any declared `decimals`.

### Relationship fields (Phase 2+)

| `widget.type`                   | Spartan Control                            | Phase |
| ------------------------------- | ------------------------------------------ | ----- |
| `select`                        | `<brn-select>` with observable data source | 2     |
| `multiple-select`               | `<brn-select multiple>`                    | 2     |
| `async-search-select`           | Composable `useAsyncSearch` + select       | 3     |
| `async-search-multiple-select`  | Composable `useAsyncSearch` + multi-select | 3     |
| `grid-select-element`           | Composable `useGridSelect` + dialog        | 3     |
| `grid-select-multiple-elements` | Composable `useGridSelect` + pivot table   | 3     |
| `grid-elements-manager`         | Composable `useGridManager` + inline CRUD  | 3     |

---

## 10. pickModel Defaults

Initial FormGroup values by property type:

| YAML Type                                       | Default |
| ----------------------------------------------- | ------- |
| `varchar`, `char`, `text`, `password`           | `''`    |
| `int`, `smallint`, `bigint`, `decimal`, `float` | `null`  |
| `boolean`                                       | `false` |
| `enum`                                          | `null`  |
| `enum` (array)                                  | `[]`    |
| `date`, `timestamp`                             | `null`  |
| `id`                                            | `''`    |

---

## 11. Validator Generation

From property metadata:

```typescript
const validators = [];
if (!property.nullable) validators.push('Validators.required');
if (property.maxLength) validators.push(`Validators.maxLength(${property.maxLength})`);
if (property.minLength) validators.push(`Validators.minLength(${property.minLength})`);
if (property.length) {
  // char type: fixed length
  validators.push(`Validators.minLength(${property.length})`);
  validators.push(`Validators.maxLength(${property.length})`);
}
```

---

## 12. Exclusions (never rendered in forms)

Filtered by `getFormGroupFieldsProperties` + `isAllowProperty`:

- **Always excluded**: `createdAt`, `updatedAt`, `deletedAt` (audit timestamps)
- **Always excluded**: `rowId` (auto-increment internal)
- **Always excluded**: `meta` (jsonb metadata, manual only)
- **Hidden in form**: `id` — included in FormGroup for submit, **NOT rendered**
- **Excluded by flag**: `widget.isDetailHidden: true`
- **Excluded by flag**: `readonly: true` — unlike `widget.isDetailHidden`, the property is ALSO
  absent from the FormGroup model, its default, and its validators (not just the rendered control).
  The client can never instantiate or modify it; only the database default/trigger or the backend's
  own write services set it.
- **Excluded by type**: non-enum `array`, `jsonb` (manual only in Phase 1)
- **Excluded by relationship**: `one-to-many` (rendered elsewhere, not in form)

---

## 13. Ordering

Fields are rendered in the order returned by `getFormDetailFieldsProperties()`:

1. Filter out hidden/excluded properties
2. Sort by `widget.detailSort` ascending
3. Properties without `detailSort` appear last (sorted by `Infinity`)

Within the form, render order is:

1. Group by `tab` (if any) — tabs render in order of first field appearance
2. Within each tab, group by `group` (if any) — sections render in order of first field appearance
3. Within each group, sort by `detailSort`

---

## 14. Reference Target Output

### View mode, no tabs, no groups (≤5 visible fields → `cardMaxWidth: max-w-lg`)

```typescript
@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSpinnerImports,
  ],
  providers: [provideIcons({ lucideTag })],
  template: `
    <div class="space-y-3 px-6 pt-2 pb-6">
      <section
        class="max-w-lg"
        hlmCard
      >
        <div hlmCardHeader>
          <h3 hlmCardTitle>Tag Details</h3>
          <p hlmCardDescription>Tag configuration</p>
        </div>
        <div hlmCardContent>
          <form
            class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
            [formGroup]="signalForm"
            (ngSubmit)="onSubmit()"
          >
            <!-- field partials, each with its own col-span-12 md:col-span-N -->
          </form>
        </div>
      </section>
    </div>
  `,
})
export default class TagDetailComponent {
  /* ... */
}
```

### Dialog mode, with groups

Dialog width comes from `front.dialogWidth` (via `getDialogWidthClass` on `<hlm-dialog-content>`,
not shown here) — it is unrelated to the field count. The grid itself is the same `FORM_GRID_CLASS`
as the view-mode example above.

```typescript
@Component({
  selector: 'au-restaurant-detail-dialog',
  imports: [
    ReactiveFormsModule,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmButtonImports,
    HlmSpinnerImports,
    HlmFieldSeparatorImports,
  ],
  template: `
    <hlm-dialog-header>
      <h2 hlmDialogTitle>{{ mode() === 'new' ? 'Create' : 'Edit' }} Restaurant</h2>
      <p hlmDialogDescription>Restaurant configuration</p>
    </hlm-dialog-header>

    <form
      class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
      [formGroup]="signalForm"
      (ngSubmit)="onSubmit()"
    >
      <!-- group: general -->
      <h4 class="col-span-full text-sm font-semibold">General</h4>
      <!-- name, owner, city, address, phone, email fields, each with its own col-span-12 md:col-span-N -->

      <hlm-field-separator class="col-span-full" />

      <!-- group: service-config -->
      <h4 class="col-span-full text-sm font-semibold">Service Config</h4>
      <!-- mealStart, mealEnd, dinnerStart, dinnerEnd fields -->
    </form>

    <hlm-dialog-footer>
      <button
        hlmBtn
        variant="outline"
        (click)="close()"
      >
        Cancel
      </button>
      <button
        hlmBtn
        (click)="onSubmit()"
      >
        Save
      </button>
    </hlm-dialog-footer>
  `,
})
export class RestaurantDetailDialog {
  /* ... */
}
```

### View mode with tabs

Each tab panel is a plain `<section hlmCard>` — NO width class (`cardMaxWidth` only applies to the
non-tabbed view frame, Section 7).

```typescript
template: `
  <div hlmTabs [tab]="activeTab()" (tabActivated)="activeTab.set($event)">
    <hlm-tabs-list class="w-full">
      <button hlmTabsTrigger="personal-data" type="button">Personal Data</button>
      <button hlmTabsTrigger="password-change" type="button">Password</button>
    </hlm-tabs-list>

    <div hlmTabsContent="personal-data">
      <section hlmCard>
        <div hlmCardHeader>
          <h3 hlmCardTitle>Personal Info</h3>
          <p hlmCardDescription>Your personal information</p>
        </div>
        <div hlmCardContent>
          <div class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5">
            <!-- name, email, phone, department -->
          </div>
        </div>
      </section>
    </div>

    <div hlmTabsContent="password-change">
      <section hlmCard>
        <!-- password fields -->
      </section>
    </div>
  </div>
`,
```

---

## 15. Prototype-Specific Adaptations

This skill runs inside `aurora-catalyst-prototype`. When composing or auditing here, all rules above
apply **with these substitutions**:

- **No Transloco** → use direct string labels (e.g., `Name`, not `{{ t('iam.tag.Name') }}`)
- **No codegen types** → use local `.types.ts` interfaces
- **No GraphQL composables** → use Signal-based mock services
- **Standalone components**, **inline templates**, **tab indentation**

What migrates from prototype to catalyst:

- Layout and composition (field spans, tabs, groups)
- FormGroup structure (validators, pickModel)
- Component selection (which Spartan controls for which types)
- Visual hierarchy decisions

What does NOT migrate:

- Mock services (replaced by Aurora codegen)
- Direct string labels (replaced by Transloco)

---

## 16. Success Criteria (for composition)

A composed form is correct when:

1. Every visible field uses the correct partial per dispatch
2. Every field's `col-span-12 md:col-span-N` matches `resolveFieldSpan(property)` (honoring
   `widget.span` when declared, else `getDefaultSpan`) AFTER `applyAutoExpand` runs on its container
3. Every container (form, group block, tab panel) uses the same `FORM_GRID_CLASS`
   (`grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5`) — it never varies by mode or field count
4. The FormGroup has the correct validators and pickModel defaults per type
5. Excluded properties are NOT rendered
6. `id` is in FormGroup but NOT rendered
7. Ordering follows: tab → group → detailSort
8. The partial contract (`hlm-field` → `hlmFieldLabel` → control → `hlm-field-error`) is intact
9. Switching between dialog/view mode requires only changing `front.detailMode` — the grid class is
   IDENTICAL in both modes, so no template structural change is needed beyond tabs being ignored in
   dialog mode
10. Tabs are present ONLY in view mode
11. For a non-tabbed view-mode form, `cardMaxWidth` matches the visible field count (`max-w-lg` ≤5,
    `max-w-3xl` ≤10, full width >10) — not applicable to a tabbed view form or to dialog mode
