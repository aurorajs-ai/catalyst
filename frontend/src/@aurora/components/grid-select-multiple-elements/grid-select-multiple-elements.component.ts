import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLink2Off, lucidePlus } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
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
import { GridPickDialogComponent } from '../grid-pick-dialog/grid-pick-dialog.component';

export interface ManagerLoadingState {
  readonly linked?: boolean;
  readonly candidates?: boolean;
}

/**
 * Many-to-many relationship manager. Renders a persistent server-paginated
 * outer table of LINKED items + an internal `<au-grid-pick-dialog>` for
 * adding CANDIDATE items. Every interaction (link, unlink, paginate, sort,
 * search) emits an event — the host owns the data and mutations.
 *
 * The outer-table selection persists by id across paginate/sort/search,
 * EVEN if previously-selected rows are no longer in the current
 * `linkedData.rows`. `unlinkRequested(ids[])` may emit ids the user is not
 * currently seeing — the consumer SHOULD confirm with a count before
 * mutating (e.g. via `hlm-alert-dialog`).
 *
 * Discards the previous Apply/Cancel picker contract entirely.
 */
@Component({
  selector: 'au-grid-select-multiple-elements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    FlexRenderDirective,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmIconImports,
    HlmSpinnerImports,
    HlmTableImports,
    TablePaginationComponent,
    TableSearchComponent,
    GridPickDialogComponent,
  ],
  providers: [provideIcons({ lucideLink2Off, lucidePlus })],
  host: { class: 'block' },
  template: `
    <section class="space-y-3">
      @if (title()) {
        <h2 class="text-base font-semibold tracking-tight">{{ title() }}</h2>
      }

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="searchPlaceholder()"
          [value]="search.value()"
          (search)="onLinkedSearch($event)"
        />
        <div class="flex items-center gap-2">
          <button
            type="button"
            [disabled]="disabled()"
            hlmBtn
            size="sm"
            (click)="onOpenDialog()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
              hlm
              size="sm"
            />
            <span class="hidden sm:inline">{{ linkButtonLabel() }}</span>
          </button>
          <button
            type="button"
            [disabled]="disabled() || selectedCount() === 0"
            hlmBtn
            size="sm"
            variant="outline"
            (click)="onBulkUnlink()"
          >
            <ng-icon
              name="lucideLink2Off"
              class="sm:mr-1"
              hlm
              size="sm"
            />
            <span class="hidden sm:inline">
              {{ bulkUnlinkButtonLabel() }}
              @if (selectedCount() > 0) {
                ({{ selectedCount() }})
              }
            </span>
          </button>
        </div>
      </div>

      <!-- Linked table -->
      <div class="max-h-[700px] w-full overflow-auto rounded-md border">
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
            @if (loading().linked) {
              <tr hlmTr>
                <td
                  class="py-8 text-center"
                  [attr.colspan]="effectiveLinkedColumns().length"
                  hlmTd
                >
                  <hlm-spinner class="text-sm" />
                </td>
              </tr>
            } @else {
              @for (row of binding.table.getRowModel().rows; track row.id) {
                <tr hlmTr>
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
                    [attr.colspan]="effectiveLinkedColumns().length"
                    hlmTd
                  >
                    {{ emptyLinkedMessage() }}
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <au-table-pagination [table]="binding.table" />

      <!-- Candidates dialog -->
      <au-grid-pick-dialog
        [open]="dialogOpen()"
        [data]="candidatesData()"
        [columns]="candidatesColumns()"
        [disabledIds]="linkedIds()"
        [loading]="!!loading().candidates"
        [multi]="true"
        [title]="dialogTitle() || linkButtonLabel()"
        [searchPlaceholder]="searchPlaceholder()"
        [emptyMessage]="emptyCandidatesMessage()"
        (stateChange)="candidatesStateChange.emit($event)"
        (linkRequested)="onDialogLinkRequested($event)"
        (closed)="onDialogClosed()"
      />
    </section>
  `,
})
export class GridSelectMultipleElementsComponent<
  TLinked extends { id: string },
  TCandidate extends { id: string } = TLinked,
> {
  readonly linkedData = input<DataTableData<TLinked>>({ count: 0, total: 0, rows: [] });
  readonly linkedColumns = input.required<DataTableColumnDef<TLinked>[]>();
  readonly candidatesData = input<DataTableData<TCandidate>>({
    count: 0,
    total: 0,
    rows: [],
  });
  readonly candidatesColumns = input.required<DataTableColumnDef<TCandidate>[]>();
  readonly linkedIds = input<Set<string>>(new Set<string>());
  readonly loading = input<ManagerLoadingState>({});
  readonly disabled = input<boolean>(false);
  readonly defaultPageSize = input<number>(DEFAULT_PAGE_SIZE);

  readonly title = input<string>('');
  readonly dialogTitle = input<string>('');
  readonly linkButtonLabel = input<string>('Link');
  readonly bulkUnlinkButtonLabel = input<string>('Unlink selected');
  readonly rowUnlinkActionLabel = input<string>('Unlink');
  readonly searchPlaceholder = input<string>('Filter...');
  readonly emptyLinkedMessage = input<string>('No linked items');
  readonly emptyCandidatesMessage = input<string>('No candidates');

  readonly linkedStateChange = output<ServerTableState>();
  readonly candidatesStateChange = output<ServerTableState>();
  readonly linkRequested = output<string[]>();
  readonly unlinkRequested = output<string[]>();

  protected readonly dialogOpen = signal(false);
  protected readonly search = useTableSearch();

  protected readonly effectiveLinkedColumns = computed<DataTableColumnDef<TLinked>[]>(
    () => {
      const userColumns = this.linkedColumns();
      const onUnlinkRow = (row: unknown) =>
        this.unlinkRequested.emit([(row as { id: string }).id]);
      const unlinkLabel = this.rowUnlinkActionLabel();
      return [
        {
          id: 'manager-actions',
          size: 50,
          enableHiding: false,
          enableSorting: false,
          header: '',
          cell: () =>
            flexRenderComponent(GridManagerRowActionsCell, {
              inputs: {
                onRequestUnlink: onUnlinkRow,
                unlinkLabel,
              },
            }),
        },
        {
          id: 'manager-selection',
          size: 50,
          enableHiding: false,
          enableSorting: false,
          header: () => flexRenderComponent(GridManagerHeadCell),
          cell: () => flexRenderComponent(GridManagerRowCell),
        },
        ...userColumns,
      ];
    },
  );

  protected readonly binding = useDataTable<TLinked>({
    data: () => this.linkedData().rows,
    totalRows: () => this.linkedData().total,
    columns: this.effectiveLinkedColumns,
    pageSize: this.defaultPageSize(),
    manualSorting: true,
    manualPagination: true,
    getRowId: (row) => row.id,
    onSortingChange: () => this.emitLinkedStateChange(),
    onPaginationChange: () => this.emitLinkedStateChange(),
  });

  protected readonly selectedCount = computed(() => this.binding.selection.ids().size);

  constructor() {
    effect(() => {
      this.search.debouncedValue();
      this.emitLinkedStateChange();
    });
  }

  protected onLinkedSearch(value: string): void {
    this.search.set(value);
  }

  protected onOpenDialog(): void {
    if (this.disabled()) return;
    this.dialogOpen.set(true);
  }

  protected onDialogClosed(): void {
    this.dialogOpen.set(false);
  }

  protected onDialogLinkRequested(ids: string[]): void {
    if (ids.length === 0) {
      this.dialogOpen.set(false);
      return;
    }
    this.linkRequested.emit(ids);
    this.dialogOpen.set(false);
  }

  protected onBulkUnlink(): void {
    const ids = Array.from(this.binding.selection.ids());
    if (ids.length === 0) return;
    this.unlinkRequested.emit(ids);
    this.binding.selection.clear();
  }

  private emitLinkedStateChange(): void {
    this.linkedStateChange.emit({
      sorting: this.binding.sort.state(),
      pagination: this.binding.pagination.state(),
      columnFilters: [],
      search: this.search.debouncedValue(),
    });
  }
}

@Component({
  selector: 'au-grid-manager-row-actions-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucideLink2Off })],
  host: { class: 'flex' },
  template: `
    <button
      type="button"
      hlmBtn
      size="icon"
      variant="ghost"
      [attr.aria-label]="unlinkLabel()"
      (click)="onClick()"
    >
      <ng-icon
        name="lucideLink2Off"
        hlm
        size="sm"
      />
    </button>
  `,
})
export class GridManagerRowActionsCell {
  protected readonly context = injectFlexRenderContext<CellContext<unknown, unknown>>();
  readonly onRequestUnlink = input.required<(row: unknown) => void>();
  readonly unlinkLabel = input<string>('Unlink');

  protected onClick(): void {
    this.onRequestUnlink()(this.context.row.original);
  }
}

@Component({
  selector: 'au-grid-manager-row-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmCheckboxImports],
  host: { class: 'flex' },
  template: `
    <hlm-checkbox
      [checked]="context.row.getIsSelected()"
      (checkedChange)="context.row.getToggleSelectedHandler()($event)"
    />
  `,
})
export class GridManagerRowCell {
  protected readonly context = injectFlexRenderContext<CellContext<unknown, unknown>>();
}

@Component({
  selector: 'au-grid-manager-head-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmCheckboxImports],
  host: { class: 'flex' },
  template: `
    <hlm-checkbox
      [checked]="context.table.getIsAllRowsSelected()"
      [indeterminate]="context.table.getIsSomeRowsSelected()"
      (checkedChange)="context.table.toggleAllRowsSelected()"
    />
  `,
})
export class GridManagerHeadCell {
  protected readonly context = injectFlexRenderContext<HeaderContext<unknown, unknown>>();
}
