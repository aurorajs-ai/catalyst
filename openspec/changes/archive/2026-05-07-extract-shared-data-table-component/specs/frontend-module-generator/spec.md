## ADDED Requirements

### Requirement: List-component emits `<au-data-table>` instead of inline table markup

The `<mod>-list.component.ts` template SHALL emit `<au-data-table>` (the runtime component at `@aurora/components/data-table`) for the table presentation, instead of inline `<table hlmTable>` markup. The emitted line:

```html
<au-data-table
  [table]="paginated.table"
  [loading]="paginated.loading()"
  [emptyMessage]="t('<bcKebab>.<modKebab>.No<modNamesPascal>Found')"
/>
```

The component template SHALL NOT emit:

- A wrapping `<div class="max-h-[700px] w-full overflow-auto rounded-md border">` block.
- A `<div hlmTableContainer>` wrapper.
- An inline `<table hlmTable>` element with `<thead>` / `<tbody>` content.
- The `@for (headerGroup of paginated.table.getHeaderGroups(); track headerGroup.id)` loop in the header.
- The `@for (row of paginated.table.getRowModel().rows; track row.id)` loop in the body.
- The `@empty` fallback `<tr>` with the "No X found" message.

All of the above moves into `<au-data-table>`. The list template's emission shrinks from ~50 lines of inline table markup to a single `<au-data-table>` element.

The component's `auroraImports` array SHALL include `'DataTableComponent'`. The `componentImports` array (passed to `@Component.imports`) SHALL also include `'DataTableComponent'`. `HlmTableImports` is no longer required at the list-component level (it moves into `<au-data-table>`).

#### Scenario: Standalone list emits `<au-data-table>` reference

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` HTML template contains `<au-data-table [table]="paginated.table" [loading]="paginated.loading()" [emptyMessage]="t('...No...Found')" />`
- **AND** does NOT contain `<table hlmTable>`, `<div hlmTableContainer>`, or `class="max-h-[700px] w-full overflow-auto rounded-md border"` at the list level
- **AND** the imports include `DataTableComponent` from `@aurora`

#### Scenario: List-component does not import HlmTableImports

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` does NOT import `HlmTableImports` from `@spartan-ng/helm/table`
- **AND** does NOT include `HlmTableImports` in the `@Component.imports` array

#### Scenario: Embed-mode list inherits the new component

- **WHEN** the codegen processes an aggregate with `supportsEmbed === true` (e.g. `iam/permission` for the `bounded-context` parent)
- **THEN** the emitted list-component renders `<au-data-table>` regardless of `mode === 'standalone' | 'embed'`
- **AND** the embed mode in the parent's detail shell (`<au-permission-list mode="embed">` inside the `grid-elements-manager` partial) renders the same `<au-data-table>` instance — no separate code path

### Requirement: `<au-data-table>` component lives in `@aurora/components/data-table`

The runtime component file SHALL exist at `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.component.ts` and export `DataTableComponent<T>`. The component SHALL be exported from the `@aurora/components` public API barrel so consumers can import it as `import { DataTableComponent } from '@aurora'`.

The component SHALL accept the following inputs:

- `table: Table<T>` (required) — the TanStack table instance.
- `loading: boolean` (default `false`) — whether to show a spinner inside the empty state.
- `emptyMessage: string` (default `'No items'`) — the message to render when there are zero rows and `loading === false`.
- `rowClickable: (row: Row<T>) => boolean` (default `() => false`) — predicate that determines whether a row gets `cursor-pointer hover:bg-muted` styling and a click handler.

The component SHALL emit one output:

- `rowClick: T` — fires only when `rowClickable(row) === true` and the user clicks the row. The emitted value is `row.original`.

The component's template SHALL render:

- A scroll wrapper with classes `max-h-[700px] w-full overflow-auto rounded-md border`.
- A `<table hlmTable>` directly inside the wrapper (NO `<div hlmTableContainer>` intermediate).
- A sticky `<thead class="bg-muted sticky top-0 z-10" hlmTHead>` with one `<tr>` per header group, rendering each header via `*flexRender="header.column.columnDef.header; props: header.getContext()"`.
- A `<tbody hlmTBody>` rendering rows via `@for (row of table().getRowModel().rows; track row.id)`. Each row is a `<tr hlmTr>` with conditional `cursor-pointer` + `hover:bg-muted` classes when `rowClickable(row) === true`. Each cell is a `<td class="py-2 pr-0 pl-2" hlmTd>` rendering via `*flexRender="cell.column.columnDef.cell; props: cell.getContext()"`.
- An `@empty` fallback `<tr>` with a single `<td class="h-24 text-center" [attr.colspan]="columnCount()">` that shows `<hlm-spinner class="text-sm" />` when `loading() === true`, otherwise `{{ emptyMessage() }}`.

The `@empty` branch — and ONLY the `@empty` branch — is where the loading spinner appears. During refetch with existing rows, the OLD rows remain visible until new rows arrive (no row replacement with a spinner). This matches the standalone `<au-X-list>` pre-extraction behavior and prevents the "TBODY collapse during refetch" class of bugs documented in the `grid-multi-render-as-shell-section` archive memo.

#### Scenario: `<au-data-table>` renders rows from a non-empty table

- **WHEN** a host renders `<au-data-table [table]="t">` where `t.getRowModel().rows.length > 0`
- **THEN** the rendered HTML contains one `<tr hlmTr>` per row
- **AND** does NOT contain a spinner row
- **AND** does NOT contain the empty-message text

#### Scenario: `<au-data-table>` shows spinner during initial load with no rows

- **WHEN** a host renders `<au-data-table [table]="t" [loading]="true">` where `t.getRowModel().rows.length === 0`
- **THEN** the rendered HTML contains `<hlm-spinner>` inside the `@empty` `<td>`
- **AND** does NOT contain the empty-message text

#### Scenario: `<au-data-table>` shows empty message when not loading and no rows

- **WHEN** a host renders `<au-data-table [table]="t" [loading]="false" [emptyMessage]="'No items'">` where `t.getRowModel().rows.length === 0`
- **THEN** the rendered HTML contains the text `No items` inside the `@empty` `<td>`
- **AND** does NOT contain `<hlm-spinner>`

#### Scenario: `<au-data-table>` keeps old rows visible during refetch

- **WHEN** the host's table data signal swaps from one set of rows to another (paginate, search, sort) — i.e. `loading()` toggles to `true` then back to `false` while `table().getRowModel().rows` is briefly the SAME old rows, then becomes the new rows
- **THEN** the rendered DOM does NOT briefly show a single spinner row replacing the table
- **AND** the TBODY contains the previous rows continuously until the new rows arrive
- **AND** consequently the `<table>`'s rendered height does NOT collapse to a single-row height during the swap

#### Scenario: `<au-data-table>` opt-in row-click

- **WHEN** a host renders `<au-data-table [table]="t" [rowClickable]="canPick" (rowClick)="onPick($event)">` and the user clicks a row R where `canPick(R) === true`
- **THEN** the row R has classes `cursor-pointer` and `hover:bg-muted`
- **AND** `(rowClick)` fires with `R.original` as payload

- **WHEN** the user clicks a row R where `canPick(R) === false`
- **THEN** the row R does NOT have `cursor-pointer` or `hover:bg-muted` classes
- **AND** `(rowClick)` does NOT fire
