## Why

The administrator has no control over where or how custom fields are laid out on a consuming entity's form. Fields inside a group come out in an undefined order (`custom-field-definition` has no `sort`, and the catalog query sends no `order`), groups are always stacked below the static fields ordered only by `group.sort` (the host computes `sort ?? Infinity`, while the YAML promises an "alphabetical/creation" fallback that no code implements), every field's width is fixed by its type, and `custom-field-group.icon` is a Lucide name that nothing renders. Task T-185 records the owner decisions (2026-09-23) that close these gaps.

## What Changes

- **Schema (`tools` BC).** `custom-field-group` gains `isTab` (boolean, not null, default `false`) and `headerClasses` (varchar, nullable); its `icon` becomes an image URL (varchar lengthened to 2046) and its `sort` description is corrected. `custom-field-definition` gains `sort` (small unsigned integer, nullable) and `classes` (varchar, nullable). Both modules are regenerated back and front with the catalyst CLI, and a drizzle migration adds the columns.
- **Catalog contract.** The `CustomFieldCatalogService` port types (`CustomFieldCatalogGroup`/`Definition`) and the capture types (`CustomFieldCaptureGroup`/`Definition`) carry `rowId`, `isTab`, `headerClasses`, `sort` and `classes`; the `tools` adapter maps them.
- **Ordering.** New pure functions in `@aurora/components/custom-field-capture-form/lib/` order groups by `group.sort` and each group's definitions by `definition.sort`: ascending, NULLs last, ties broken by `rowId`. They replace the host's `sort ?? Infinity` computed in the generated form and form-embed.
- **Group-tabs in the generated view-mode form.** A group with `isTab: true` renders as its own tab (group label plus `<img>` icon), after the YAML tabs. Groups that are not tabs render inside the FIRST panel, below the static fields. A form with no YAML tabs switches at runtime: with no group-tab it stays flat as today; with at least one, the static fields move to a first tab labelled with the module's singular key (`<bc>.<module>.<ModulePascal>`). The static field markup is emitted once, in an `ng-template`, for both branches. `au-custom-field-capture-form` stays a presentational leaf; the host passes it a subset of groups per panel.
- **Dialog and embedded forms.** Where YAML tabs are not honored (`front.detailMode: dialog`) and in the form-embed (always rendered inside a dialog), a group-tab renders as a normal section, in `group.sort` order.
- **Error mark.** A group-tab with an invalid, touched field shows the same `!` marker as a YAML tab, and `submit()` switches to the first tab with errors, group-tabs included (new pure function `customFieldGroupHasErrors`).
- **Admin classes.** `definition.classes` and `group.headerClasses` are merged with `hlm()` over the per-type default width and the default header classes; admin classes win only where they conflict (`md:col-span-4` replaces the `md` default without losing `col-span-12`).
- **Tailwind safelist.** A new `@source inline()` block in `frontend/src/styles.css` forces the grid span (`col-span-1..12`, base, `md:`, `lg:`) and the margin and padding scale into the build, documented as a contract (comment block beside the directive plus a pointer from the `catalyst-tools` skill). This is a conscious difference with YAML `widget.span`, which is resolved at codegen time and always written literally in code. The directive and its documented contract are a new architectural artifact, **owner-approved in T-185 (2026-09-23)**.
- **Frame.** For a `hasCustomFields` view-mode form, `view-frame.eta` no longer wraps the form in its outer card; the form owns its card(s) so both runtime branches render correctly.
- **Fixture.** The `fixture` BC front modules are regenerated to pick up the template change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `custom-fields`: groups and definitions carry layout attributes (`isTab`, `headerClasses`, icon as URL, definition `sort` and `classes`).
- `custom-field-value-frontend`: where the capture section is placed (flat, first panel, own tab, dialog section), the ordering rule, the error mark on group-tabs, the class merge and the Tailwind safelist contract.
- `frontend-module-generator`: `view-frame.eta` omits its card for a `hasCustomFields` form, and `HlmTabsImports` is also imported by a view-mode `hasCustomFields` form without YAML tabs.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-004` — mantiene: the set of groups that surface to an entity is unchanged; this change only decides how the surfaced groups are ordered and placed.
- `BR-TOOLS-CUSTOM-FIELD-006` — mantiene: required semantics are unchanged; a required field inside a group-tab still blocks Save through the host form.

### Nuevas

- en `tools/custom-field` — Los grupos, las pestañas-grupo y los campos de un grupo se ordenan por `sort` ascendente, con los nulos al final y el empate resuelto por `rowId`
- en `tools/custom-field` — Un grupo con `isTab` se pinta en su propia pestaña, después de las pestañas del YAML; los grupos que no son pestaña van en la primera pestaña bajo los campos estáticos; sin pestañas en el YAML la primera pestaña lleva el nombre singular del módulo; en un diálogo el grupo-pestaña se pinta como sección

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY: the regenerated `tools` and `fixture` modules are reconciled file by file through `.origin`, never by bulk accept.
- `HR-PORTS-001` — COMPLY: the new ordering, error and class functions live in `@aurora/components/custom-field-capture-form/lib/` and import nothing from the `tools` domain; the `tools` adapter stays the only place that reads `Tools*` types.
- `HR-BARRELS-004` — COMPLY: the new lib file is exported through the folder's `index.ts`; the adapter keeps its deliberate file-level imports (documented bundle exemption).
- `HR-BARRELS-002` — COMPLY: no `@bridges` barrel is touched; the regenerated `tools` modules keep their generated barrels.
- `HR-BRIDGES-002` — COMPLY: the regenerated `*.field-schema.ts` of `tools` adds scalar columns only; no cross-BC relation is added.
- `HR-PERSISTENCE-001` — COMPLY: the regenerated update handlers keep `Obj.diffAtomic`; no hand-written persistence code is added.
- `HR-FLOWS-001` — COMPLY: no hand-written backend flow is added; the backend change is regenerated code only.
- `HR-ACL-001` — COMPLY: no `as unknown as` cast is added under `backend/src/@app/`.
- `HR-MODES-001` — COMPLY: the change runs in Framework mode (it edits `packages/cli` templates and `@aurora`), where extracting reusable pure functions is the expected shape.

## Impact

- `blueprint/tools/custom-field-group.aurora.yaml`, `blueprint/tools/custom-field-definition.aurora.yaml` and their locks.
- `backend/src/@app/tools/custom-field-group/`, `backend/src/@app/tools/custom-field-definition/` (regenerated), the `@api` DTOs and GraphQL SDL, `backend/src/database/migrations/drizzle/` (new migration).
- `frontend/src/app/domains/admin/apps/tools/custom-field-group/`, `.../custom-field-definition/` (regenerated admin screens, catalog query and adapter).
- `frontend/src/@aurora/components/custom-field-capture-form/` (types, new lib file, component).
- `frontend/src/styles.css` (safelist block).
- `packages/cli/src/templates/codegen/` (form, form-embed, `form-body.eta`, `view-frame.eta`) plus a generator helper for the view card width, and generator tests under `packages/cli/test/codegen/frontend/` and the typecheck harness stubs.
- `frontend/src/app/domains/admin/apps/fixture/` (regenerated fixture forms).
- `backend/.claude/skills/catalyst-tools/SKILL.md` (pointer to the safelist contract), the skill registry and the packager mirror.
- Out of scope: the generated list (custom-field column order), the `custom-field-value-generation` backend write path, and search.
