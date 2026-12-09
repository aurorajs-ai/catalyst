/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  DataTable,
  DataTableViews,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelection,
  listContainerClass,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideUsers } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type IamRole } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { ROLE_LIST_CONFIG } from '../data-access/role.list-config';
import { getRoleStandaloneColumns } from '../role.columns';
import { RoleListActionsCell } from './role-list-actions-cell.component';
import {
  NoKnownPermissionsError,
  parsePermissionIds,
  RolePermissionsTransfer,
} from './role-permissions-transfer.service';

@Component({
  imports: [
    RouterLink,
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    DataTableViews,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertDialogImports,
    HlmButtonImports,
  ],
  providers: [provideIcons({ lucidePlus, lucideUsers }), provideTranslocoScope('iam')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="iam.role.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideUsers"
            class="text-[1em]"
          />
          {{ t('iam.role.Title') }}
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
          />
        </div>
        <div class="flex items-center gap-2">
          <a
            hlmBtn
            size="sm"
            data-tour="iam.role.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('iam.role.Role') }}</span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="iam.role.filter"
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
            filename="roles"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('iam.role.NoRolesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog #deleteDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('iam.role.Role') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: roleToDelete()?.name }) }}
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

      <!-- Import permissions confirmation dialog -->
      <hlm-alert-dialog #importDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('iam.role.ImportPermissions') }}</h2>
            <p hlmAlertDialogDescription>
              {{
                t('iam.role.ImportPermissionsConfirmation', {
                  name: permissionsImport()?.role.name,
                  count: permissionsImport()?.ids.length,
                })
              }}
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
              (click)="onConfirmImportPermissions(); ctx.close()"
            >
              {{ t('iam.role.ImportPermissions') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class RoleListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly permissionsTransfer = inject(RolePermissionsTransfer);

  // widgets
  private readonly deleteDialog = viewChild<HlmAlertDialog>('deleteDialog');
  private readonly importDialog = viewChild<HlmAlertDialog>('importDialog');

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'iam.role.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<IamRole> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly roleToDelete = signal<IamRole | null>(null);
  readonly permissionsImport = signal<{ role: IamRole; ids: string[] } | null>(null);

  // columns
  // The list hides the many-to-many permissions and accounts columns; the role
  // detail manages both relations.
  private readonly baseColumns = getRoleStandaloneColumns({ translator: this.transloco }).filter(
    (c) => c.id !== 'permissions.name' && c.id !== 'accounts.email',
  );
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<IamRole>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RoleListActionsCell, {
          inputs: {
            onRequestEdit: (role: IamRole) => this.onEdit(role),
            onRequestDelete: (role: IamRole) => this.onDelete(role),
            onRequestCopyPermissions: (role: IamRole) => this.onCopyPermissions(role),
            onRequestImportPermissions: (role: IamRole) => this.onImportPermissions(role),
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

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Roles' }]);
  private readonly list = useGraphqlList<IamRole>(ROLE_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<IamRole>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
  });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    resolved: this.dataResolved?.workingState,
    enabled: () => true,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(role: IamRole) {
    this.router.navigate(['/iam/role/edit', role.id]);
  }

  onDelete(role: IamRole) {
    this.roleToDelete.set(role);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const role = this.roleToDelete();
    if (!role) return;

    try {
      await lastValueFrom(this.list.deleteById!(role.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.roleToDelete.set(null);
    }
  }

  async onCopyPermissions(role: IamRole) {
    let count = 0;
    let readFailed = false;
    let roleIsEmpty = false;

    // clipboard.write() must run synchronously in the click handler: after an awaited round-trip
    // the transient user activation is gone and Safari rejects. The blob is a promise resolved
    // once the read completes.
    const blob = this.permissionsTransfer.readPermissionIds(role.id).then(
      (ids) => {
        if (ids.length === 0) {
          roleIsEmpty = true;
          throw new Error('The role has no permissions to copy');
        }
        count = ids.length;
        return new Blob([JSON.stringify(ids)], { type: 'text/plain' });
      },
      (error: unknown) => {
        readFailed = true;
        throw error;
      },
    );

    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
      toast.success(this.transloco.translate('iam.role.PermissionsCopied', { count }));
    } catch {
      if (roleIsEmpty) {
        toast.error(this.transloco.translate('iam.role.RoleHasNoPermissionsToCopy'));
      } else if (!readFailed) {
        // read errors are displayed by GRAPHQL_ERROR_HANDLER
        toast.error(this.transloco.translate('iam.role.PermissionsCopyFailed'));
      }
    }
  }

  async onImportPermissions(role: IamRole) {
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch {
      // an unreadable clipboard is treated like an invalid one
    }

    const ids = parsePermissionIds(text);
    if (!ids) {
      toast.error(this.transloco.translate('iam.role.InvalidPermissionsClipboard'));
      return;
    }

    this.permissionsImport.set({ role, ids });
    this.importDialog()?.open();
  }

  async onConfirmImportPermissions() {
    const pending = this.permissionsImport();
    if (!pending) return;

    try {
      const { added, removed, missing } = await this.permissionsTransfer.importPermissions(
        pending.role.id,
        pending.ids,
      );
      const key =
        missing > 0 ? 'iam.role.PermissionsImportedWithMissing' : 'iam.role.PermissionsImported';
      toast.success(this.transloco.translate(key, { added, removed, missing }));
    } catch (error) {
      if (error instanceof NoKnownPermissionsError) {
        toast.error(this.transloco.translate('iam.role.NoKnownPermissionsToImport'));
      }
      // other errors are displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.permissionsImport.set(null);
    }
  }
}
