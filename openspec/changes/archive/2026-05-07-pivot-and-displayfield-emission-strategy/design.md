## Context

Three interlocking codegen problems surfaced when generating richer schemas in `aurora-catalyst`:

1. **Aggregates without `name`**. `iam/account` has fields `id, rowId, type, code, email, username, isActive, clientId, tags, scopes` — no `name`. The list-component template hardcodes `<row>?.name` in its delete confirmation toast, and the FK column auto-include from SPEC-17 hardcodes `target.name` for header rendering. Both fail TS2339 against `IamAccount` and any other aggregate without a `name` property.

2. **Pivot aggregates** (e.g. `iam/permission-role`, `iam/role-account`). Auto-derived from m2m relationships declared in parent YAMLs (`role.aurora.yaml::permissions`, `role.aurora.yaml::accounts`, `account.aurora.yaml::scopes`). Their `IamPermissionRole` / `IamRoleAccount` types have only `permissionId + roleId` (or `roleId + accountId`) — no single `id`, no `name`. The list-component template emits `router.navigate(['<bc>/<mod>/edit', <row>.id])`, `lastValueFrom(deleteById(<row>.id))`, and `<row>?.name` in the delete dialog — all three fail TS2339 against pivot types.

3. **`grid-select-multiple-elements` widget**. The runtime `<au-grid-select-multiple-elements>` is the SPEC-10 manager pattern (`linkedData / candidatesData / linkRequested / unlinkRequested` orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>`). The pre-`fix-codegen-template-emission-bugs` partial emitted the legacy `[value]/[options]/[columns]` model — incompatible with the runtime API. The fix-emission-bugs change deferred the widget by reducing the partial to a stub and filtering it out of `form-body.eta::isRenderableField`. The deferral is owed.

The unifying architectural rule (confirmed by the project owner): **in Aurora, pivots are NEVER first-class.** A pivot is, structurally, an aggregate auto-synthesized from a many-to-many relationship between two parents. It exists as backend storage and a typed GraphQL surface, but never as a frontend list/detail/form. Its representation in the UI is the widget declared on the m2m field on one or both parent aggregates. If a pivot ever needs association attributes (`assignedAt`, `assignedBy`), that is hand-authored work outside the codegen.

This rule resolves problems (2) and (3) cleanly: pivots get NO frontend emission, so the broken `<row>.id` / `<row>?.name` references vanish. The manager widget renders inside the form (where the YAML places it), with the orchestrator instantiated in the detail shell and passed to the form via signal-based inputs/outputs.

For problem (1), `front.displayField` (single field name) plus `front.templateDisplayField` (interpolation template for composite labels) replaces the hardcoded `name` reference. Default fallback to `'name'` keeps every existing schema working byte-equivalent — only aggregates without `name` need to declare the attribute.

## Goals / Non-Goals

**Goals:**

- Resolve all Class 5 errors deferred from `fix-codegen-template-emission-bugs`. After this change, `tsc -p tsconfig.app.json` exits 0 across `aurora-catalyst/frontend` for any aggregate generated from the canary set.
- Restore the `grid-select-multiple-elements` widget UX. Roles can manage their permissions from the role detail form; the same applies to any m2m pair where one or both parents declare the widget.
- Codify the pivot rule. The codegen treats m2m-derived aggregates as backend-only, never as frontend UI subjects. Future schemas inherit the rule structurally without a flag.
- Update the YAML schema (`aurora-json-schema/aurora-1.4.json`) so editors and validators recognize the two new `front.*` attributes.
- Preserve the dumb-leaf form contract from SPEC-08. The form receives data and emits events; it does NOT instantiate orchestrators, fetch data, or own pivot mutation lifecycles.

**Non-Goals:**

- Pivots with association attributes. If a pivot ever needs `assignedAt` / `assignedBy` / etc., that is a manual extension done with AI-assisted dev, NOT a codegen path. A future change may add an opt-in override flag if this becomes a recurring need.
- Composite primary keys for non-pivot aggregates. No such case exists in the canary; not addressed.
- Routes with composite IDs. Pivots have no routes (because no detail), so the question is moot.
- Renaming the runtime selector `aurora-grid-select-element` to `au-grid-select-element` for prefix consistency. Runtime cleanup, separate change.
- Schema validation that fails the regen if `displayField` is missing on an aggregate without `name`. The `'name'` default + a missing-property fallback is enough; if the runtime fails because the property doesn't exist, the developer fixes it via YAML.

## Decisions

### Decision 1 — Pivot detection is structural, not flagged

A pivot is detected by the codegen as: an aggregate whose properties consist entirely of FK ids (no own state) AND whose existence was synthesized from a many-to-many relationship declared in another aggregate's YAML. The codegen tracks m2m declarations across parent YAMLs (cross-schema pass) and marks the resulting aggregates as pivots in the in-memory schema model. No `front.kind` flag is added — the rule is dogma in Aurora's domain model.

**Why over alternative (schema flag `front.kind: pivot`):** Aurora's owner stated the rule is structural and universal ("una pivot SIEMPRE nace de una m2m"). A flag would invite drift between intent and structure. If a developer ever needs to override (e.g., a pivot with assoc-attributes that should be first-class), that is a manual flow with AI assistance — not a codegen path.

### Decision 2 — Pivots skip list/detail/form/columns/routes; keep types/queries/data-access

Frontend emission for pivots:
- list.component.ts.eta → SKIP
- detail.component.ts.eta → SKIP
- form.component.ts.eta → SKIP
- form-embed.component.ts.eta → SKIP
- list-actions-cell.component.ts.eta → SKIP
- columns.ts.eta → SKIP
- routes.ts entries (codewriter) → SKIP

Frontend emission KEPT for pivots (manager widget needs them):
- aurora.types.ts (the `IamPermissionRole`, `IamRoleAccount` GraphQL types)
- list-config.ts (used by `useRelationshipPivot` for the candidates table)
- detail-config.ts (referenced by the orchestrator for membership ops)
- graphql.ts (queries: paginate, findById, create, delete)
- i18n keys (translation entries used by the manager widget's column headers, etc.)

The skip is implemented in `front.handler.ts` by extending `excludedFiles` with the pivot's component files when `isPivotAggregate(schema)` is true.

**Why over alternative (skip everything including types):** the manager widget needs the pivot's GraphQL surface to do link/unlink operations and to fetch the linked rows. Skipping types would break the manager.

### Decision 3 — `grid-select-multiple-elements` rendering: Modelo X.1 (form receives signals as inputs)

The widget renders WHERE the YAML declares it — inside the form-body, via the form-body dispatch. The form receives the orchestrator's signals as inputs and emits the orchestrator's events as outputs:

**Form inputs** (signal-based, per aggregate property declared with the widget):
- `linkedData: input<DataTableData<TLinked>>`
- `linkedColumns: input<DataTableColumnDef<TLinked>[]>`
- `candidatesData: input<DataTableData<TCandidate>>`
- `candidatesColumns: input<DataTableColumnDef<TCandidate>[]>`
- `linkedIds: input<Set<string>>`
- `loading: input<ManagerLoadingState>`

**Form outputs**:
- `linkedStateChange: output<ServerTableState>`
- `candidatesStateChange: output<ServerTableState>`
- `linkRequested: output<string[]>`
- `unlinkRequested: output<string[]>`

**Detail shell template** instantiates `useRelationshipPivot<TLinked, TCandidate, TPivot>({ parentId, parentField, childField, ... })` and binds form events:

```typescript
// In detail.component.ts.eta (per grid-multi widget on the aggregate):
readonly permissionsPivot = useRelationshipPivot<IamPermission, IamPermission, IamPermissionRole>({
  parentId: this.parentId,
  parentField: 'roleId',
  childField: 'permissionId',
  // ... config: list-configs for linked + candidates, columns factories ...
});
```

In the template:

```html
<au-role-form
  [linkedData]="permissionsPivot.linked.data()"
  [linkedColumns]="permissionsPivot.linked.columns"
  [candidatesData]="permissionsPivot.candidates.data()"
  [candidatesColumns]="permissionsPivot.candidates.columns"
  [linkedIds]="permissionsPivot.membership.linkedIds()"
  [loading]="permissionsPivot.membership.loading()"
  (linkRequested)="permissionsPivot.membership.link($event)"
  (unlinkRequested)="permissionsPivot.membership.unlink($event)"
  (linkedStateChange)="permissionsPivot.linked.setState($event)"
  (candidatesStateChange)="permissionsPivot.candidates.setState($event)"
/>
```

The form's template body for the widget:

```html
@if (mode() === 'edit') {
  <au-grid-select-multiple-elements
    [linkedData]="linkedData()"
    [linkedColumns]="linkedColumns()"
    [candidatesData]="candidatesData()"
    [candidatesColumns]="candidatesColumns()"
    [linkedIds]="linkedIds()"
    [loading]="loading()"
    (linkRequested)="linkRequested.emit($event)"
    (unlinkRequested)="unlinkRequested.emit($event)"
    (linkedStateChange)="linkedStateChange.emit($event)"
    (candidatesStateChange)="candidatesStateChange.emit($event)"
  />
}
```

**Why over alternatives X.2 / X.3 (form instantiates orchestrator):** the form's contract from SPEC-08 is "dumb leaf — owns FormGroup + validators + field layout, NOT mutations / fetching / shell concerns." Instantiating `useRelationshipPivot` inside the form would break that contract: the form would gain fetching responsibilities and need to know about parent IDs. Modelo X.1 keeps the contract intact; the cost is more inputs/outputs between shell and form, which is acceptable since manager widgets are rare per form (typically 0-2).

### Decision 4 — Manager widget renders only in `mode === 'edit'`; mutations are instant API calls

The widget is gated by `@if (mode() === 'edit')` in the form template. Reasoning:

- Membership operations (link / unlink) require a `parentId`. In `mode === 'new'`, the parent has not been created yet — `parentId` is null.
- Buffering link/unlink in local state and flushing on form submit (option γ) is significantly more code (local membership buffer + post-create flush + error handling for partial failures) for marginal UX gain.
- The simple flow — create parent → save → navigate to edit → manage membership — is the established Aurora pattern for similar concerns (grid-elements-manager from SPEC-15 also gates on `mode === 'edit'`).

Each link / unlink is an instant API call (POST / DELETE on the pivot table). The widget's `(linkRequested)` and `(unlinkRequested)` events bubble up to the shell's `useRelationshipPivot.membership.link / unlink` methods, which call `useGraphqlInsert` / `useGraphqlDelete` immediately. No buffering, no batching.

**Implication for the form contract:** when a property declares `widget.type: 'grid-select-multiple-elements'`, the form does NOT add a FormControl for that property. The property is excluded from `signalForm.controls`, NOT included in `signalForm.value`, and NOT in the form's create/update payload. The codegen detects this widget type when emitting the FormGroup declaration and skips the property.

This is a meaningful divergence from the sibling m2m widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`), which keep their `permissionIds: string[]` FormControl and submit with the form. The codegen branches based on `widget.type`.

**Why over alternatives β / γ:** β (rendered disabled with placeholder) creates UX confusion — the widget looks like it should work; γ (buffer + flush) is too much code for too little benefit. α is the simplest and matches Aurora's existing conventions.

### Decision 5 — `front.displayField` + `front.templateDisplayField` (duplicated by intent)

Two YAML attributes under `front`:

- `displayField` (string, optional, default `'name'`). Names a single property of the aggregate that holds its human-readable label. Used in: list delete confirmation toast (`<row>?.[displayField]`), FK column data accessor (`target.<displayField>`), header rendering when no template is declared.
- `templateDisplayField` (string, optional, default falls back to `displayField`). Interpolation template for composite displays — e.g. `'{code} - {name}'`. Codegen substitutes `{fieldName}` with the actual property reference at emit time.

Separation of concerns: `displayField` answers "which field stores the label?"; `templateDisplayField` answers "how do we render the label when one field isn't enough?". They never collide — `displayField` is a leaf data accessor, `templateDisplayField` is a presentation rule.

**Default behavior** (no schema declaration): `displayField` resolves to `'name'`, `templateDisplayField` falls back to `displayField`. Aggregates with `name` work byte-equivalent to pre-change.

**Aggregates without `name`** (e.g. `iam/account`): the developer adds `front: { displayField: 'email' }` to the YAML. The codegen now references `email` everywhere it would have referenced `name`.

**No fail-fast validation.** If a developer forgets to declare `displayField` on an aggregate without `name`, the codegen emits code that references the missing property, and TypeScript catches it at the `tsc -p tsconfig.app.json` step. The existing TS error message is clear enough; adding a codegen-level validation pass would duplicate the check and is not in scope.

**Why over alternative (single attribute supporting both string and template):** mixing concerns into one attribute (e.g., "if the value contains `{`, treat as template; otherwise as field name") creates ambiguity for property names that legitimately contain braces. The duplicated-by-intent approach is explicit and unambiguous.

### Decision 6 — JSON schema update is part of this change (cross-repo)

The aurora YAML schema lives at `/Users/carlos/Projects/aurora/aurora-json-schema/aurora-1.4.json` (separate repo). To register the two new attributes, the JSON schema's `front` object definition gains:

```json
"displayField": {
  "type": "string",
  "description": "Property name used as the human-readable display label for this aggregate. Defaults to 'name'.",
  "minLength": 1
},
"templateDisplayField": {
  "type": "string",
  "description": "Interpolation template for composite display labels (e.g. '{code} - {name}'). Defaults to '{<displayField>}'.",
  "minLength": 1
}
```

This is a cross-repo edit. Tasks in this change include: (a) read the current shape of `front` in `aurora-1.4.json`, (b) draft the additions, (c) commit / PR in the `aurora-json-schema` repo. The actual git workflow for that repo is the maintainer's call (this change documents the requirement; it doesn't auto-PR).

**Why update 1.4 and not introduce 1.5:** the new attributes are additive (existing schemas without them validate via the default). Bumping the schema version would force every consumer to upgrade their `$schema` reference unnecessarily.

### Decision 7 — Orphan pivot files: warning + manual `rm`

When this change ships, projects with pre-existing pivot directories under `<bc>/<pivot>/` (frontend) will have orphan files: `*-list.component.ts`, `*-detail.component.ts`, `*-form.component.ts`, `*.columns.ts`, `*-list-actions-cell.component.ts`, plus their `.origin.ts` siblings if present.

The codegen prints, on first regen after the change:

```
[ORPHAN PIVOT FILES] iam/permission-role/ — these files are no longer generated by the codegen. The aggregate is a pivot (auto-derived from a many-to-many relationship) and is not represented as a standalone module. Safe to delete the following:
  ✗ iam/permission-role/features/permission-role-list.component.ts
  ✗ iam/permission-role/features/permission-role-detail.component.ts
  ✗ iam/permission-role/features/permission-role-form.component.ts
  ✗ iam/permission-role/features/permission-role-form-embed.component.ts
  ✗ iam/permission-role/features/permission-role-list-actions-cell.component.ts
  ✗ iam/permission-role/permission-role.columns.ts
  ✓ iam/permission-role/data-access/permission-role.list-config.ts (KEEP — used by manager)
  ✓ iam/permission-role/data-access/permission-role.detail-config.ts (KEEP)
  ✓ iam/permission-role/data-access/permission-role.graphql.ts (KEEP)
```

The developer reviews the list and `rm` the orphan files manually. The codegen NEVER deletes user files (sacred rule).

**Why over alternative β (codegen deletes):** codegen-driven deletion is dangerous. If a developer hand-edited a pivot's list-component for any reason, automatic deletion would lose the work silently. The warning + manual rm respects developer agency.

**Why over γ (deprecated shim):** generating `<file>.deprecated.ts` files clutters the project with placeholders that exist only to slow the inevitable cleanup. Better to print the warning loudly and trust the developer to act.

## Risks / Trade-offs

- **[Risk] Pivot detection misclassifies an aggregate with all-FK properties that is NOT actually m2m-derived.**
  Hypothetical: an aggregate `audit-log` whose all properties are FKs to other aggregates but isn't synthesized from a parent's m2m declaration. → Mitigation: the detection rule is "auto-synthesized from m2m", not "all-FK". The codegen tracks m2m declarations across parent YAMLs and only marks the resulting aggregates. A coincidentally all-FK aggregate that is NOT m2m-derived stays a normal aggregate.

- **[Risk] A developer's hand-edited pivot file is silently left orphan.**
  After this change ships, any hand-edits in `<pivot>/features/*.ts` become dead code on disk. → Mitigation: the `[ORPHAN PIVOT FILES]` warning lists every affected file explicitly. Developers see it on first regen and can rescue customizations from `git log` before deleting. The change archive memo also flags this.

- **[Risk] The form's I/O surface for grid-multi widgets balloons (~10 inputs + 4 outputs per widget).**
  An aggregate with 3 grid-multi widgets would have ~42 form I/O ports just for membership, plus its normal field inputs. → Mitigation: aggregates with multiple grid-multi widgets are rare. If the surface gets unwieldy, a future refactor can introduce a `ManagerBundle` typed object that bundles the 6 inputs + 4 outputs per widget, reducing the count to 1 input + 1 output bundle per widget. Out of scope for this change.

- **[Risk] `mode='new'` UX confusion: user creates a role, doesn't see permissions UI, doesn't realize they need to save first.**
  → Mitigation: documentation and i18n. The form's empty-state where the manager widget WOULD appear can show a translated message: `t('iam.role.PermissionsAvailableAfterSave')`. Out of scope to add this i18n string in this change — it's a UX polish for downstream.

- **[Risk] `templateDisplayField` parsing is fragile.**
  Template interpolation `'{code} - {name}'` requires substituting `{fieldName}` with `<row>.<fieldName>` at codegen time. Edge cases: nested braces, unescaped braces in literal text, fields whose names contain non-identifier characters. → Mitigation: the codegen's template parser uses a strict regex `/\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g` (only valid JS identifier names). Anything else is treated as literal text. Documentation specifies the constraint.

- **[Trade-off] Cross-repo coordination.**
  The JSON schema lives in a separate repo. This change documents the required edit, but the actual git workflow (PR, version bump, etc.) is the `aurora-json-schema` maintainer's call. → Mitigation: a task in tasks.md captures the cross-repo edit explicitly with the required JSON snippet; the maintainer can copy-paste.

## Migration Plan

1. Update `aurora-json-schema/aurora-1.4.json` to register `front.displayField` and `front.templateDisplayField` (cross-repo). This unblocks IDE / editor schema validation immediately.
2. Implement the codegen changes in `aurora-catalyst-cli`:
   - New domain helper `isPivotAggregate(schema)` and `getDisplayFieldRef(schema)` / `getTemplateDisplayFieldRef(schema)` in `src/generator/domain/property-filters.ts` (or a new helper file).
   - `front.handler.ts` extends `excludedFiles` for pivot aggregates and emits the `[ORPHAN PIVOT FILES]` warning.
   - Form template `__module_name__-form.component.ts.eta` adds `linkedData / candidatesData / linkedColumns / candidatesColumns / linkedIds / loading` inputs + `linkedStateChange / candidatesStateChange / linkRequested / unlinkRequested` outputs per grid-multi widget; excludes the property from `signalForm.controls`.
   - Detail shell template `__module_name__-detail.component.ts.eta` instantiates `useRelationshipPivot` per grid-multi widget and binds form I/O.
   - Form-body partial un-filters `GRID_SELECT_MULTIPLE_ELEMENTS` from `isRenderableField`.
   - Manager widget partial `partials/relationships/grid-select-multiple-elements.eta` rewrites the stub into the actual element with manager-pattern bindings.
   - List template `__module_name__-list.component.ts.eta` reads `<row>?.[displayField]` in the delete confirmation; uses `getDisplayFieldRef` helper.
   - Columns template `__module_name__.columns.ts.eta` resolves `target.<displayField>` for FK columns; uses `templateDisplayField` for header label when declared.
3. Update downstream YAMLs:
   - `aurora-catalyst/blueprint/iam/account.aurora.yaml`: add `front.displayField: email` (or `username` — owner picks).
   - Any other aggregate without `name` in blueprint (audit during preflight).
4. Regenerate the canary set (`iam/{tag, bounded-context, permission, tenant, account, role}`):
   - For non-pivot aggregates: regen produces normal output with `displayField`-aware emission.
   - For role specifically: form gains the manager widget bindings; detail shell instantiates `useRelationshipPivot` for `permissions` and `accounts` m2m fields.
   - Pivot directories (`iam/permission-role/`, `iam/role-account/`): regen does NOT emit list/detail/form/columns. The `[ORPHAN PIVOT FILES]` warning lists the files to delete.
5. Manual cleanup: developer runs `rm` on the listed orphan files.
6. Run `pnpm exec tsc --noEmit -p tsconfig.app.json` in `aurora-catalyst/frontend`. Expect EXIT=0 (all Class 5 errors resolved).
7. Manual UX smoke: open `iam/role` form in edit mode; confirm permissions and accounts manager widgets render and operate (link / unlink instant API calls visible in network tab).

**Rollback**: revert template files in CLI; revert `aurora-1.4.json` in the JSON schema repo; the manually-deleted orphan pivot files need to be restored from git.

## Open Questions

- Should the codegen also emit a tooltip / aria-label hint on the manager widget explaining "Save first to manage membership" when somehow rendered in mode='new'? Currently `@if (mode() === 'edit')` hides it entirely. UX polish for a follow-up.
- Should `templateDisplayField` support escapes for literal `{` / `}` characters? The strict regex skips literal braces (treats them as text), but explicit escape syntax (`\{`, `\}`) might be cleaner. Defer to first use case that needs it.
- The detail shell's `useRelationshipPivot` instantiation needs cross-schema lookups (target aggregate's list-config path, columns factory path). The mechanics already exist for FK column auto-include (SPEC-17) and the resolver template — reusing the same cross-schema mappers should suffice. Verify during apply.
