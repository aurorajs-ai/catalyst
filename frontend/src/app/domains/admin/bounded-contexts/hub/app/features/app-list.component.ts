/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED (H1):
 *   - Added credential dialog shown once after successful registration (design D6).
 *   - onDialogSave now extracts credentials from the create response and shows them.
 * MANUALLY MAINTAINED (H2 — add-hub-app-edit):
 *   - Added Edit item wiring: onEdit(), onRequestEdit input on actions cell, mode-dependent
 *     dialog title and submit button label (t('Create') vs t('Save')).
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ColumnToggle,
  DataTable,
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
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBlocks, lucideCopy, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmIconImports,
    HlmSpinnerImports,
    AppFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideCopy, lucideBlocks }), provideTranslocoScope('hub')],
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
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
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
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('hub.app.App') }}</span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="hub-apps"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('hub.app.NoAppsFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create dialog -->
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
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('hub.app.App') }}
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
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('hub.app.App') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: $safeNavigationMigration(appToDelete()?.name) }) }}
            </p>
            <!-- MANUALLY MAINTAINED (H2): warn that OAuth credentials + SSO die immediately -->
            <p
              class="mt-2 rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800"
            >
              {{ t('hub.app.DeleteWarning') }}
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

      <!-- MANUALLY MAINTAINED (H1): Show-once credential dialog (design D6).
           Appears ONCE after successful registration. Secret is never shown again. -->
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
                >{{ envBlock() }}</pre
              >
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
                hlm
                size="sm"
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
  readonly appToDelete = signal<HubApp | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<HubApp | null>(null);
  // MANUALLY MAINTAINED (H1): one-time credential dialog state
  readonly credentialDialogOpen = signal(false);
  readonly lastCredentials = signal<HubAppCredentials | null>(null);
  readonly envBlock = () => {
    const c = this.lastCredentials();
    if (!c) return '';
    return [
      `OAUTH_STRATEGY=aurora-hub`,
      `OAUTH_APPLICATION_CODE=${c.code}`,
      `OAUTH_APPLICATION_SECRET=${c.secret}`,
      `OAUTH_REDIRECT_URI=${c.redirectUri}`,
      `OAUTH_HUB_SERVER_URL=${c.hubServerUrl}`,
    ].join('\n');
  };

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
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as DataTableData<HubApp> | undefined;
    if (seed) this.paginated.seed(seed);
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
      if (this.dialogMode() === 'new') {
        // MANUALLY MAINTAINED (H1): use detail.create directly to capture credentials (design D6).
        // shell.save() discards the result; we need the GraphQL response to show the one-time bundle.
        const result = await firstValueFrom(
          this.shell.detail.create(value as unknown as Record<string, unknown>),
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
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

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

  onDelete(app: HubApp) {
    this.appToDelete.set(app);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const app = this.appToDelete();
    if (!app) return;

    try {
      await lastValueFrom(this.shell.list.deleteById(app.id));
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
}
