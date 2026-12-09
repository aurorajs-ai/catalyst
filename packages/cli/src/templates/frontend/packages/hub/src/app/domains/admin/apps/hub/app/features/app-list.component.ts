/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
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
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBlocks, lucideCopy, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type HubApp, type HubAppCredentials } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { getAppStandaloneColumns } from '../app.columns';
import { APP_DETAIL_CONFIG } from '../data-access/app.detail-config';
import { APP_LIST_CONFIG } from '../data-access/app.list-config';
import { AppFormComponent } from './app-form.component';
import { AppListActionsCell } from './app-list-actions-cell.component';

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
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    AppFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideBlocks, lucideCopy }), provideTranslocoScope('hub')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'hub'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideBlocks"
            class="text-[1em]"
          />
          {{ t('hub.app.Title') }}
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
          <button
            hlmBtn
            size="sm"
            data-tour="hub.app.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('hub.app.App') }}</span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="hub.app.filter"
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
            filename="apps"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('hub.app.NoAppsFound')"
        data-tour="hub.app.table"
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
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }} {{ t('hub.app.App') }}
            </h3>
            <p hlmDialogDescription>{{ t('hub.app.AppDetailsDescription') }}</p>
          </hlm-dialog-header>
          <au-app-form
            #form
            [initial]="dialogInitial()"
            [mode]="dialogMode()"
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
              type="submit"
              [disabled]="
                form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
              "
              data-tour="hub.app.save"
              form="app-form"
              hlmBtn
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
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('hub.app.App') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: appToDelete()?.name }) }}
            </p>
            <!-- #region customizations -->
            <p
              class="mt-2 rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800"
            >
              {{ t('hub.app.DeleteWarning') }}
            </p>
            <!-- #endregion customizations -->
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
      <!-- #region customizations -->
      <hlm-dialog
        [state]="credentialDialogOpen() ? 'open' : 'closed'"
        (closed)="credentialDialogOpen.set(false)"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('hub.app.CredentialsTitle') }}</h3>
            <p hlmDialogDescription>{{ t('hub.app.CredentialsDescription') }}</p>
          </hlm-dialog-header>

          @if (lastCredentials()) {
            <div class="space-y-4">
              <p
                class="rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800"
              >
                {{ t('hub.app.CredentialsWarning') }}
              </p>
              <pre
                aria-label="Credentials .env block"
                class="bg-muted rounded-md px-4 py-3 font-mono text-sm break-all whitespace-pre-wrap"
                >{{ envBlock() }}</pre>
            </div>
          }

          <hlm-dialog-footer class="mt-4 gap-2">
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="onCopyCredentials()"
            >
              <ng-icon
                name="lucideCopy"
                class="mr-2"
              />
              {{ t('hub.app.CopyEnvBlock') }}
            </button>
            <button
              type="button"
              hlmBtn
              (click)="ctx.close()"
            >
              {{ t('hub.app.CredentialsDone') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
      <!-- #endregion customizations -->
    </div>
  `,
})
export default class AppListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'hub.app.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<HubApp> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly appToDelete = signal<HubApp | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<HubApp | null>(null);

  /* #region customizations */
  readonly credentialDialogOpen = signal(false);
  readonly lastCredentials = signal<HubAppCredentials | null>(null);
  readonly envBlock = computed(() => {
    const c = this.lastCredentials();
    if (!c) return '';
    return [
      `OAUTH_STRATEGY=aurora-hub`,
      `OAUTH_APPLICATION_CODE=${c.code}`,
      `OAUTH_APPLICATION_SECRET=${c.secret}`,
      `OAUTH_REDIRECT_URI=${c.redirectUri}`,
      `OAUTH_HUB_SERVER_URL=${c.hubServerUrl}`,
    ].join('\n');
  });
  /* #endregion customizations */

  // columns
  private readonly baseColumns = getAppStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<HubApp>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AppListActionsCell, {
          inputs: {
            onRequestEdit: (app: HubApp) => this.onEdit(app),
            onRequestDelete: (app: HubApp) => this.onDelete(app),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Apps' }]);
  readonly shell = useAggregateShell<HubApp>({
    listConfig: APP_LIST_CONFIG,
    detailConfig: APP_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<HubApp>({
    paginate: (input) => this.shell.list.paginate(input),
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

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(app: HubApp) {
    const obj = await this.shell.fetchForEdit(app.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: HubApp) {
    try {
      /* #region customizations */
      if (this.dialogMode() === 'new') {
        // shell.save() discards the result; we need the GraphQL response to show the one-time bundle.
        const result = await firstValueFrom(
          this.shell.detail.create!(value as unknown as Record<string, unknown>),
        );
        const saved = (result?.data?.['hubCreateApp'] as HubApp | null) ?? null;

        toast.success(
          `${this.transloco.translate('Created.M')} ${this.transloco.translate('Successfully')}`,
        );
        this.dialogOpen.set(false);
        await this.paginated.refetch();

        const credentials = saved?.credentials;
        if (credentials) {
          this.lastCredentials.set(credentials);
          this.credentialDialogOpen.set(true);
        }
      } else {
        await this.shell.save(value, this.dialogMode());
        toast.success(
          `${this.transloco.translate('Updated.M')} ${this.transloco.translate('Successfully')}`,
        );
        this.dialogOpen.set(false);
        await this.paginated.refetch();
      }
      /* #endregion customizations */
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(app: HubApp) {
    this.appToDelete.set(app);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const app = this.appToDelete();
    if (!app) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(app.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.appToDelete.set(null);
    }
  }

  /* #region customizations */
  onCopyCredentials(): void {
    const block = this.envBlock();
    if (!block) return;
    navigator.clipboard
      .writeText(block)
      .then(() => {
        toast.success(this.transloco.translate('hub.app.CopiedToClipboard'));
      })
      .catch(() => {
        toast.error(this.transloco.translate('hub.app.CopyFailed'));
      });
  }
  /* #endregion customizations */
}
