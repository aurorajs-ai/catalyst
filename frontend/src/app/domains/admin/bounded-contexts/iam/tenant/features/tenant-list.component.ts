/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  ColumnToggleComponent,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationIncludes,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelectionComponent,
  RowSelectionComponent,
  TableExportComponent,
  TableFiltersComponent,
  TablePaginationComponent,
  TableSearchComponent,
  useAggregateShell,
  useBreadcrumbs,
  useDataTable,
  type ColumnFilter,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { Operator } from '@aurorajs.dev/core-common';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGitFork, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { type IamTenant } from '@src/src/app/aurora.types';
import {
  flexRenderComponent,
  FlexRenderDirective,
  type SortingState,
} from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { TENANT_DETAIL_CONFIG } from '../data-access/tenant.detail-config';
import { TENANT_LIST_CONFIG } from '../data-access/tenant.list-config';
import { getTenantStandaloneColumns } from '../tenant.columns';
import { TenantFormComponent } from './tenant-form.component';
import { TenantListActionsCell } from './tenant-list-actions-cell.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
    HlmDialogImports,
    HlmSpinnerImports,
    TenantFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideGitFork }), provideTranslocoScope('iam')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      class="space-y-3 px-4 pt-2 pb-6 sm:px-6"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideGitFork"
            class="text-[1em]"
          />
          {{ t('iam.tenant.Title') }}
        </h1>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          (search)="onSearch($event)"
        />
        <div class="flex items-center gap-2">
          <button
            hlmBtn
            size="sm"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
              hlm
              size="sm"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('iam.tenant.Tenant') }}</span>
          </button>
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
            filename="tenants"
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
                    {{ t('iam.tenant.NoTenantsFound') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <au-table-pagination [table]="table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }} {{ t('iam.tenant.Tenant') }}
            </h3>
            <p hlmDialogDescription>{{ t('iam.tenant.TenantDetailsDescription') }}</p>
          </hlm-dialog-header>
          <au-tenant-form
            #form
            [initial]="dialogInitial()"
            [mode]="dialogMode()"
            [parentOptions]="parentOptions()"
            (save)="onDialogSave($event)"
            (cancel)="ctx.close()"
          />
          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              type="button"
              [disabled]="form.signalForm.invalid || form.signalForm.pristine || shell.loading()"
              hlmBtn
              (click)="form.submit()"
            >
              @if (shell.loading()) {
                <hlm-spinner class="text-sm" />
              }
              {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('iam.tenant.Tenant') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: tenantToDelete()?.name }) }}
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
export default class TenantListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // signals
  private readonly searchValue = signal('');
  private readonly columnFilters = signal<ColumnFilter[]>([]);
  private readonly dataResolved = this.route.snapshot.data['pagination'] as {
    pagination: DataTableData<IamTenant>;
    parentOptions: IamTenant[];
  };
  readonly pagination = signal<DataTableData<IamTenant>>(
    this.dataResolved?.pagination ?? { count: 0, rows: [], total: 0 },
  );
  readonly tenantToDelete = signal<IamTenant | null>(null);

  // state detail dialog
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<IamTenant | null>(null);
  readonly parentOptions = signal<IamTenant[]>(this.dataResolved?.parentOptions ?? []);

  // columns
  private readonly baseColumns = getTenantStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relationIncludes = getRelationIncludes(this.baseColumns);
  protected readonly columns: DataTableColumnDef<IamTenant>[] = [
    {
      id: 'actions',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(TenantListActionsCell, {
          inputs: {
            onRequestEdit: (tenant: IamTenant) => this.onEdit(tenant),
            onRequestDelete: (tenant: IamTenant) => this.onDelete(tenant),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Tenants' }]);
  readonly shell = useAggregateShell<IamTenant>({
    listConfig: TENANT_LIST_CONFIG,
    detailConfig: TENANT_DETAIL_CONFIG,
  });
  private readonly list = this.shell.list;
  private readonly dataTable = useDataTable<IamTenant>({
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

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(tenant: IamTenant) {
    const obj = await this.shell.fetchForEdit(tenant.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: IamTenant) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.fetchData();
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    }
  }

  onDelete(tenant: IamTenant) {
    this.tenantToDelete.set(tenant);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const tenant = this.tenantToDelete();
    if (!tenant) return;

    try {
      await lastValueFrom(this.list.deleteById(tenant.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.fetchData();
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    } finally {
      this.tenantToDelete.set(null);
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
    const include = this.relationIncludes.length > 0 ? this.relationIncludes : undefined;
    const obj = await lastValueFrom(
      this.list.paginate({ query: { where, order, offset, limit, include } }),
    );
    this.pagination.set(obj);
  }
}
