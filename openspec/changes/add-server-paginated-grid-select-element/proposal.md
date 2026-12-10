# Proposal

## Why

The `grid-select-element` widget (many-to-one picker in a dialog) loads the WHOLE target table into the form through the resolver, and its dialog has no pagination and a search that only re-emits a string nobody consumes. Its trigger label is the raw id, because the generated form binds no `displayWith`. A user who has to pick one record among many, looking at several columns, needs a navigable list inside the dialog, and the owner expects this need to recur.

## What Changes

- **BREAKING (runtime API, 0 consumers measured):** `GridSelectElement` stops owning a hand-rolled `<table>` and a client-side `useDataTable`. It becomes a trigger button plus `au-grid-pick-dialog` in single-pick mode (`multi=false`). Inputs `options` and output `searchChange` are removed; it gains `data`, `selected` and the output `stateChange: ServerTableState`. The selector is renamed `aurora-grid-select-element` → `au-grid-select-element`.
- The label of the selected value comes from the record (`selected`) or from the picked row, never from the current page. The generated form binds `displayWith` from the target's `front.displayField`, so the trigger no longer shows the raw id.
- The server scope of the dialog is pagination, sort and search. Search reaches every column the target marks searchable, relation columns included. Per-column filters are out of scope (owner decision; reasons in `design.md`, AC #1 table). `au-grid-pick-dialog` keeps its data contract (`stateChange` keeps `filter: null`), gains the two fixes below, and its spec text is corrected to the real data contract. `grid-select-multiple-elements` does not change.
- The generator wires one server-paginated picker per `grid-select-element` property in the component that owns the form's data: the detail shell (`detailMode: view`) or the list component (`detailMode: dialog`, both the standalone and the embed form). The picker composes `useGraphqlList` (which wraps `useGraphqlPaginate`) and `usePaginatedDataTable`, with in-memory state (no URL). The first page is requested when the dialog opens.
- The resolver stops pre-loading the full target table (`queryGet`) for `grid-select-element`. The record's linked value is reloaded by id (`with<Mod>LinkedLabels`) when the target's label reads a relation path, through `queryPaginate`.
- A nullable relation (`nullable` not `false`) can be cleared: `grid-select-element` gains `showClear`, the opt-in input `search-select` already has, and the generated partial sets it, so the form sends `null`. A `nullable: false` relation shows no clear control (AC #9).
- The footer of `au-grid-pick-dialog` counts the selected rows of every page, the same number its Apply button shows: `au-table-pagination` gains an optional `selectedCount` input that the dialog binds (owner decision, option A). Its default labels («Cancel», «Add selected», «Filter...») render through root Transloco keys when the host binds none (AC #10).
- The YAML gains no key: `widget.type: grid-select-element` plus `relationship` is the whole declaration. Columns and searchable flags come from what the TARGET module declares.
- Stale documentation of a `webComponent.type` / `displayFields` YAML surface that the CLI does not implement is replaced by the real contract.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `relationship-components`: `grid-select-element` gets a host-paginated contract built on `grid-pick-dialog`; the `grid-pick-dialog` requirements state its real data contract (host owns `usePaginatedDataTable`, the dialog uses `useDataTable` in manual mode), count the cross-page selection in the footer and translate the default labels; `grid-select-element` can clear a nullable value; the unit-test requirement follows the new contract.
- `frontend-module-generator`: the `grid-select-element.eta` partial, the form inputs for that widget, the resolver option pre-load, and the linked-label reload change; new requirements cover the generated picker host per `detailMode` and the YAML declaration of the widget.

## Processes affected

None. The change lives in the framework (`@aurora/components`, the CLI generator and its templates); `blueprint/` has no `aurora` bounded context and no `processes.yaml` references these widgets.

## Business rules affected

None. No rule in `blueprint/business-rules-index.json` governs framework components or the generator.

## Harness rules applicable

- HR-PORTS-001 COMPLY — the components under `frontend/src/@aurora/` import nothing from `@app`/`app/`; the data comes in as inputs from the generated host.
- HR-BARRELS-005 COMPLY — generated hosts import the target's `LIST_CONFIG` and columns factory through the target's data-access sub-barrel and module barrel, as the existing GSME and filter-source emission already does; the components keep their relative intra-`@aurora` imports.
- HR-BARRELS-002 COMPLY — matched by the `frontend/src/@aurora/**` path only; the change touches no `@bridges` barrel.

## Impact

- Runtime (`frontend/src/@aurora/components/`): `grid-select-element/` (component, spec, stories, host-integration spec) `grid-pick-dialog/` (footer count, translated default labels, JSDoc/stories text), `data-table/components/table-pagination.component.ts` (optional `selectedCount`) and the root key `AddSelected` in `public/i18n/{en,es}.json`, with their byte-identical mirrors under `packages/cli/src/templates/frontend/application/src/@aurora/components/`. `grid-select-multiple-elements/` is untouched.
- Generator (`packages/cli/`): `partials/relationships/grid-select-element.eta`; `__module_name__-form.component.ts.eta`, `__module_name__-form-embed.component.ts.eta`, `__module_name__-detail.component.ts.eta`, `__module_name__-list.component.ts.eta`, `__module_name__.resolvers.ts.eta`; `partials/form/view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`; `generator/domain/cross-schema-resolver.ts` (`getLinkedLabelRelations`); mocha tests and fixtures under `packages/cli/test/codegen/frontend/`.
- Documentation: `.claude/skills/catalyst-schema/{SKILL.md,front-presentation.md,patterns-workflow.md}`, `packages/cli/CLAUDE.md`, their monorepo template mirrors, and the skill registry.
- Installed applications receive the component change with `catalyst upgrade` and the new emission on their next `catalyst generate` of a module that declares the widget.
