/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  ColumnToggleComponent,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelectionComponent,
  RowSelectionComponent,
  TableExportComponent,
  TableFiltersComponent,
  TablePaginationComponent,
  TableSearchComponent,
  useBreadcrumbs,
  useDataTable,
  useGraphqlList,
  type ColumnFilter,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { Operator } from '@aurorajs.dev/core-common';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucidePuzzle } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { type IamBoundedContext } from '@src/src/app/aurora.types';
import {
  flexRenderComponent,
  FlexRenderDirective,
  type SortingState,
} from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getBoundedContextStandaloneColumns } from '../bounded-context.columns';
import { BOUNDED_CONTEXT_LIST_CONFIG } from '../data-access/bounded-context.list-config';
import { BoundedContextListActionsCell } from './bounded-context-list-actions-cell.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FlexRenderDirective,
    TranslocoDirective,
    NgIcon,
    ColumnToggleComponent,
    TableExportComponent,
    TableFiltersComponent,
    TablePaginationComponent,
    TableSearchComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmIconImports,
    HlmTableImports,
  ],
  providers: [provideIcons({ lucidePlus, lucidePuzzle }), provideTranslocoScope('iam')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      class="space-y-3 px-4 pt-2 pb-6 sm:px-6"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucidePuzzle"
            class="text-[1em]"
          />
          {{ t('iam.bounded-context.Title') }}
        </h1>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          (search)="onSearch($event)"
        />
        <div class="flex items-center gap-2">
          <a
            hlmBtn
            size="sm"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
              hlm
              size="sm"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('iam.bounded-context.BoundedContext') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="onFiltersChange($event)"
          />
          <au-column-toggle
            [table]="table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="table"
            [columns]="exportableColumns()"
            filename="bounded-contexts"
          />
        </div>
      </div>

      <!-- Table -->
      <div class="max-h-[700px] w-full overflow-auto rounded-md border">
        <div hlmTableContainer>
          <table hlmTable>
            <thead
              class="bg-muted sticky top-0 z-10"
              hlmTHead
            >
              @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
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
              @for (row of table.getRowModel().rows; track row.id) {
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
                    [attr.colspan]="columns.length"
                    hlmTd
                  >
                    {{ t('iam.bounded-context.NoBoundedContextsFound') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <au-table-pagination [table]="table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('iam.bounded-context.BoundedContext') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: boundedContextToDelete()?.name }) }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="onConfirmDelete(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class BoundedContextListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // signals
  private readonly searchValue = signal('');
  private readonly columnFilters = signal<ColumnFilter[]>([]);
  readonly pagination = signal<DataTableData<IamBoundedContext>>(
    this.route.snapshot.data['pagination'],
  );
  readonly boundedContextToDelete = signal<IamBoundedContext | null>(null);

  // columns
  private readonly baseColumns = getBoundedContextStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<IamBoundedContext>[] = [
    {
      id: 'actions',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(BoundedContextListActionsCell, {
          inputs: {
            onRequestEdit: (boundedContext: IamBoundedContext) => this.onEdit(boundedContext),
            onRequestDelete: (boundedContext: IamBoundedContext) => this.onDelete(boundedContext),
          },
        }),
    },
    {
      id: 'select',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => flexRenderComponent(HeadSelectionComponent),
      cell: () => flexRenderComponent(RowSelectionComponent),
    },
    ...this.baseColumns,
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.BoundedContexts' }]);
  private readonly list = useGraphqlList<IamBoundedContext>(BOUNDED_CONTEXT_LIST_CONFIG);
  private readonly dataTable = useDataTable<IamBoundedContext>({
    data: () => this.pagination()?.rows ?? [],
    columns: this.columns,
    totalRows: () => this.pagination()?.total ?? 0,
    pageSize: DEFAULT_PAGE_SIZE,
    manualSorting: true,
    manualPagination: true,
    onSortingChange: (sorting) => this.fetchData({ sorting }),
    onPaginationChange: (pagination) =>
      this.fetchData({
        offset: pagination.pageIndex * pagination.pageSize,
        limit: pagination.pageSize,
      }),
  });
  protected readonly table = this.dataTable.table;

  // ─── methods ────────────────────────────────────────────────

  onSearch(value: string) {
    this.searchValue.set(value);
    this.fetchData({ offset: 0 });
  }

  onFiltersChange(filters: ColumnFilter[]) {
    this.columnFilters.set(filters);
    this.fetchData({ offset: 0 });
  }

  onEdit(boundedContext: IamBoundedContext) {
    this.router.navigate(['/iam/bounded-context/edit', boundedContext.id]);
  }

  onDelete(boundedContext: IamBoundedContext) {
    this.boundedContextToDelete.set(boundedContext);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const boundedContext = this.boundedContextToDelete();
    if (!boundedContext) return;

    try {
      await lastValueFrom(this.list.deleteById(boundedContext.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.fetchData();
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    } finally {
      this.boundedContextToDelete.set(null);
    }
  }

  private async fetchData(
    params: { sorting?: SortingState; offset?: number; limit?: number } = {},
  ) {
    const state = this.table.getState();
    const order = buildSortOrder(params.sorting ?? state.sorting);
    const offset = params.offset ?? state.pagination.pageIndex * state.pagination.pageSize;
    const limit = params.limit ?? state.pagination.pageSize;
    const searchWhere = buildSearchWhere(this.searchValue(), this.searchColumns);
    const filterWhere = buildFilterWhere(this.columnFilters());
    const where =
      searchWhere && filterWhere
        ? { [Operator.and]: [searchWhere, filterWhere] }
        : (searchWhere ?? filterWhere);
    const obj = await lastValueFrom(this.list.paginate({ query: { where, order, offset, limit } }));
    this.pagination.set(obj);
  }
}
