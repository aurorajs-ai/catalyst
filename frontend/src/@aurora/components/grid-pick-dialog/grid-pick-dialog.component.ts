import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  type CellContext,
  flexRenderComponent,
  FlexRenderDirective,
  type HeaderContext,
  injectFlexRenderContext,
} from '@tanstack/angular-table';
import { useTableSearch } from '../../composables/atoms/data-table/use-table-search';
import { useDataTable } from '../../composables/presets/use-data-table';
import { TablePaginationComponent } from '../data-table/components/table-pagination.component';
import { TableSearchComponent } from '../data-table/components/table-search.component';
import {
  DEFAULT_PAGE_SIZE,
  type DataTableColumnDef,
  type DataTableData,
  type ServerTableState,
} from '../data-table/types';

/**
 * Reusable server-paginated picker dialog. The host owns `data` (server-
 * paginated) and reacts to `stateChange` (sort/page/search) to fetch new
 * pages. The dialog is purely a presentation layer — no fetcher, no Apollo.
 *
 * Cross-page persistent selection by id (via `getRowId: r => r.id` and
 * `useTableSelection` atom inside `useDataTable`). `disabledIds` rows
 * render a done-icon and are non-selectable.
 *
 * Two modes via `multi`:
 *   - `multi=true` (default) — multi-row selection with Apply/Cancel footer.
 *   - `multi=false` — single-pick. Clicking a non-disabled row immediately
 *     emits `linkRequested([id])` and `closed`. The selection column is hidden.
 */
@Component({
  selector: 'au-grid-pick-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FlexRenderDirective,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    HlmTableImports,
    TablePaginationComponent,
    TableSearchComponent,
  ],
  providers: [provideIcons({ lucideCheck })],
  host: { class: 'block' },
  template: `
    <hlm-dialog
      [state]="open() ? 'open' : 'closed'"
      (closed)="onDialogClosed()"
    >
      <hlm-dialog-content
        class="sm:max-w-3xl"
        *hlmDialogPortal="let ctx"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>{{ title() }}</h2>
        </hlm-dialog-header>

        <au-table-search
          [placeholder]="searchPlaceholder()"
          [value]="search.value()"
          (search)="onSearchEmit($event)"
        />

        <div class="max-h-[480px] overflow-auto rounded-md border">
          <table hlmTable>
            <thead
              class="bg-muted sticky top-0 z-10"
              hlmTHead
            >
              @for (headerGroup of binding.table.getHeaderGroups(); track headerGroup.id) {
                <tr hlmTr>
                  @for (header of headerGroup.headers; track header.id) {
                    <th
                      [style.width.px]="header.getSize() !== 150 ? header.getSize() : null"
                      [attr.colSpan]="header.colSpan"
                      hlmTh
                    >
                      @if (!header.isPlaceholder) {
                        <ng-container
                          *flexRender="
                            header.column.columnDef.header;
                            props: header.getContext();
                            let headerText
                          "
                        >
                          <div [innerHTML]="headerText"></div>
                        </ng-container>
                      }
                    </th>
                  }
                </tr>
              }
            </thead>
            <tbody hlmTBody>
              @if (loading()) {
                <tr hlmTr>
                  <td
                    class="py-8 text-center"
                    [attr.colspan]="effectiveColumns().length"
                    hlmTd
                  >
                    <hlm-spinner class="text-sm" />
                  </td>
                </tr>
              } @else {
                @for (row of binding.table.getRowModel().rows; track row.id) {
                  <tr
                    [class.cursor-pointer]="!multi() && row.getCanSelect()"
                    [class.hover:bg-muted]="!multi() && row.getCanSelect()"
                    hlmTr
                    (click)="onRowClick(row.original)"
                  >
                    @for (cell of row.getVisibleCells(); track cell.id) {
                      <td
                        class="py-2 pr-0 pl-2"
                        hlmTd
                      >
                        <ng-container
                          *flexRender="
                            cell.column.columnDef.cell;
                            props: cell.getContext();
                            let cellText
                          "
                        >
                          <div [innerHTML]="cellText"></div>
                        </ng-container>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr hlmTr>
                    <td
                      class="h-24 text-center"
                      [attr.colspan]="effectiveColumns().length"
                      hlmTd
                    >
                      {{ emptyMessage() }}
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <au-table-pagination [table]="binding.table" />

        <hlm-dialog-footer>
          <button
            type="button"
            hlmBtn
            variant="outline"
            (click)="onCancel(ctx)"
          >
            {{ cancelLabel() }}
          </button>
          @if (multi()) {
            <button
              type="button"
              [disabled]="selectedCount() === 0"
              hlmBtn
              (click)="onApply(ctx)"
            >
              {{ applyLabel() }}
            </button>
          }
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class GridPickDialogComponent<T extends { id: string }> {
  readonly data = input<DataTableData<T>>({ count: 0, total: 0, rows: [] });
  readonly columns = input.required<DataTableColumnDef<T>[]>();
  readonly disabledIds = input<Set<string>>(new Set<string>());
  readonly loading = input<boolean>(false);
  readonly multi = input<boolean>(true);
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly applyLabel = input<string>('Add selected');
  readonly cancelLabel = input<string>('Cancel');
  readonly searchPlaceholder = input<string>('Filter...');
  readonly emptyMessage = input<string>('No results');
  readonly disabledRowTooltip = input<string>('Already linked');
  readonly defaultPageSize = input<number>(DEFAULT_PAGE_SIZE);

  readonly stateChange = output<ServerTableState>();
  readonly linkRequested = output<string[]>();
  readonly closed = output<void>();

  protected readonly search = useTableSearch();

  protected readonly effectiveColumns = computed<DataTableColumnDef<T>[]>(() => {
    if (!this.multi()) return this.columns();
    return [
      {
        id: 'pick-selection',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: () => flexRenderComponent(GridPickDialogHeadCell),
        cell: () => flexRenderComponent(GridPickDialogRowCell),
      },
      ...this.columns(),
    ];
  });

  protected readonly binding = useDataTable<T>({
    data: () => this.data().rows,
    totalRows: () => this.data().total,
    columns: this.effectiveColumns,
    pageSize: this.defaultPageSize(),
    manualSorting: true,
    manualPagination: true,
    getRowId: (row) => row.id,
    enableRowSelection: (row) => !this.disabledIds().has(row.original.id),
    onSortingChange: () => this.emitStateChange(),
    onPaginationChange: () => this.emitStateChange(),
  });

  protected readonly selectedCount = computed(() => this.binding.selection.ids().size);

  constructor() {
    // Emit stateChange when debounced search settles.
    effect(() => {
      this.search.debouncedValue();
      this.emitStateChange();
    });

    // Reset selection and search when the dialog closes.
    effect(() => {
      if (!this.open()) {
        this.binding.selection.clear();
        this.search.set('');
      }
    });
  }

  protected onSearchEmit(value: string): void {
    this.search.set(value);
  }

  protected onRowClick(row: T): void {
    if (this.multi()) return;
    if (this.disabledIds().has(row.id)) return;
    this.linkRequested.emit([row.id]);
    this.closed.emit();
  }

  protected onApply(ctx: { close: () => void }): void {
    const ids = Array.from(this.binding.selection.ids());
    this.linkRequested.emit(ids);
    ctx.close();
  }

  protected onCancel(ctx: { close: () => void }): void {
    ctx.close();
  }

  protected onDialogClosed(): void {
    this.closed.emit();
  }

  private emitStateChange(): void {
    this.stateChange.emit({
      sorting: this.binding.sort.state(),
      pagination: this.binding.pagination.state(),
      columnFilters: [],
      search: this.search.debouncedValue(),
    });
  }
}

@Component({
  selector: 'au-grid-pick-dialog-row-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, HlmCheckboxImports, HlmIconImports],
  providers: [provideIcons({ lucideCheck })],
  host: { class: 'flex' },
  template: `
    @if (context.row.getCanSelect()) {
      <hlm-checkbox
        [checked]="context.row.getIsSelected()"
        (checkedChange)="context.row.getToggleSelectedHandler()($event)"
      />
    } @else {
      <ng-icon
        class="text-muted-foreground"
        name="lucideCheck"
        hlm
        size="sm"
        aria-label="Already linked"
      />
    }
  `,
})
export class GridPickDialogRowCell {
  protected readonly context = injectFlexRenderContext<CellContext<unknown, unknown>>();
}

@Component({
  selector: 'au-grid-pick-dialog-head-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmCheckboxImports],
  host: {
    class: 'flex',
    'aria-label': 'Select all',
  },
  template: `
    <hlm-checkbox
      [checked]="context.table.getIsAllRowsSelected()"
      [indeterminate]="context.table.getIsSomeRowsSelected()"
      (checkedChange)="context.table.toggleAllRowsSelected()"
    />
  `,
})
export class GridPickDialogHeadCell {
  protected readonly context = injectFlexRenderContext<HeaderContext<unknown, unknown>>();
}
