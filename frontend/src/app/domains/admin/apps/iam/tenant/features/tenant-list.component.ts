/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  DataTable,
  DataTableViews,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationsNode,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelection,
  listContainerClass,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useAggregateShell,
  useBreadcrumbs,
  usePaginatedDataTable,
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGitFork, lucideLock, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type IamTenant } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { TENANT_DETAIL_CONFIG } from '../data-access/tenant.detail-config';
import { TENANT_LIST_CONFIG } from '../data-access/tenant.list-config';
import { getTenantStandaloneColumns } from '../tenant.columns';
import { TenantFormComponent } from './tenant-form.component';
import { TenantListActionsCell } from './tenant-list-actions-cell.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    DataTableViews,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertImports,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    TenantFormComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideGitFork, lucideLock }),
    provideTranslocoScope('iam'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      [class]="containerClass"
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
        <div class="flex items-center gap-2">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          <au-data-table-views
            [tableId]="tableId"
            [workingState]="urlState"
            [columnToggle]="columnToggle"
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
          />
        </div>
        <div class="flex items-center gap-2">
          <button
            hlmBtn
            size="sm"
            data-tour="iam.tenant.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('iam.tenant.Tenant') }}</span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="iam.tenant.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            #columnToggle
            [tableId]="tableId"
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="tenants"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('iam.tenant.NoTenantsFound')"
        data-tour="iam.tenant.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        closeOnOutsidePointerEvents="false"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogIsManaged() ? t('View') : dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('iam.tenant.Tenant') }}
            </h3>
            <p hlmDialogDescription>{{ t('iam.tenant.TenantDetailsDescription') }}</p>
          </hlm-dialog-header>

          <!-- A managed record is governed by another module: IAM shows it read-only, no Save. -->
          @if (dialogIsManaged()) {
            <div hlmAlert>
              <ng-icon
                name="lucideLock"
                class="text-[1em]"
              />
              <h5 hlmAlertTitle>{{ t('iam.tenant.ManagedNoticeTitle') }}</h5>
              <p hlmAlertDescription>
                {{
                  t('iam.tenant.ManagedNoticeDescription', {
                    managedBy: dialogInitial()?.managedBy,
                  })
                }}
              </p>
            </div>
          }

          <au-tenant-form
            #form
            [initial]="dialogInitial()"
            [mode]="dialogMode()"
            [locked]="dialogIsManaged()"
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
              {{ dialogIsManaged() ? t('Back') : t('Cancel') }}
            </button>
            @if (!dialogIsManaged()) {
              <button
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                form="tenant-form"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            }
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

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'iam.tenant.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<IamTenant> | undefined;
        workingState: ResolvedWorkingState;
        parentOptions: IamTenant[];
      }
    | undefined;
  readonly tenantToDelete = signal<IamTenant | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<IamTenant | null>(null);
  readonly parentOptions = signal<IamTenant[]>(this.dataResolved?.parentOptions ?? []);

  // A non-null managedBy means another module owns this record (T-201): the dialog opens
  // read-only — notice, every field disabled, no Save. Derived from the LOADED record, so it
  // locks the same way whether the dialog was reached via Edit or via the new View action.
  readonly dialogIsManaged = computed(() => this.dialogInitial()?.managedBy != null);

  // columns
  private readonly baseColumns = getTenantStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<IamTenant>[] = [
    {
      id: 'actions',
      sticky: 'left',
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
      sticky: 'left',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => flexRenderComponent(HeadSelection),
      cell: () => flexRenderComponent(RowSelection),
    },
    ...this.baseColumns,
  ];

  // relation filter sources
  protected readonly parentFilterSource = useRelationFilterSource<IamTenant>({
    listConfig: TENANT_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getTenantStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'parent.name': this.parentFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Tenants' }]);
  readonly shell = useAggregateShell<IamTenant>({
    listConfig: TENANT_LIST_CONFIG,
    detailConfig: TENANT_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<IamTenant>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    relations: () => this.relations,
  });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    relationSources: this.relationFilterSources,
    resolved: this.dataResolved?.workingState,
    enabled: () => true,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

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
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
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
      await lastValueFrom(this.shell.list.deleteById!(tenant.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.tenantToDelete.set(null);
    }
  }
}
