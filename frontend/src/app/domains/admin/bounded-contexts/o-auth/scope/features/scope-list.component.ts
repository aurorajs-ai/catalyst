/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ColumnToggleComponent,
  DataTableComponent,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelectionComponent,
  listContainerClass,
  RowSelectionComponent,
  TableExportComponent,
  TableFiltersComponent,
  TablePaginationComponent,
  TableSearchComponent,
  useAggregateShell,
  useBreadcrumbs,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTarget } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type OAuthScope } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { SCOPE_DETAIL_CONFIG } from '../data-access/scope.detail-config';
import { SCOPE_LIST_CONFIG } from '../data-access/scope.list-config';
import { getScopeStandaloneColumns } from '../scope.columns';
import { ScopeFormComponent } from './scope-form.component';
import { ScopeListActionsCell } from './scope-list-actions-cell.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggleComponent,
    DataTableComponent,
    TableExportComponent,
    TableFiltersComponent,
    TablePaginationComponent,
    TableSearchComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmIconImports,
    HlmDialogImports,
    HlmSpinnerImports,
    ScopeFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideTarget }), provideTranslocoScope('o-auth')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'o-auth'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideTarget"
            class="text-[1em]"
          />
          {{ t('o-auth.scope.Title') }}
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
            <span class="hidden sm:inline">{{ t('New.F') }} {{ t('o-auth.scope.Scope') }}</span>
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
            filename="scopes"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('o-auth.scope.NoScopesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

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
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }} {{ t('o-auth.scope.Scope') }}
            </h3>
            <p hlmDialogDescription>{{ t('o-auth.scope.ScopeDetailsDescription') }}</p>
          </hlm-dialog-header>
          <au-scope-form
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
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('o-auth.scope.Scope') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: scopeToDelete()?.name }) }}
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
export default class ScopeListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly scopeToDelete = signal<OAuthScope | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<OAuthScope | null>(null);

  // columns
  private readonly baseColumns = getScopeStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<OAuthScope>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(ScopeListActionsCell, {
          inputs: {
            onRequestEdit: (scope: OAuthScope) => this.onEdit(scope),
            onRequestDelete: (scope: OAuthScope) => this.onDelete(scope),
          },
        }),
    },
    {
      id: 'select',
      sticky: 'left',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => flexRenderComponent(HeadSelectionComponent),
      cell: () => flexRenderComponent(RowSelectionComponent),
    },
    ...this.baseColumns,
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Scopes' }]);
  readonly shell = useAggregateShell<OAuthScope>({
    listConfig: SCOPE_LIST_CONFIG,
    detailConfig: SCOPE_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<OAuthScope>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as DataTableData<OAuthScope> | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(scope: OAuthScope) {
    const obj = await this.shell.fetchForEdit(scope.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: OAuthScope) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    }
  }

  onDelete(scope: OAuthScope) {
    this.scopeToDelete.set(scope);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const scope = this.scopeToDelete();
    if (!scope) return;

    try {
      await lastValueFrom(this.shell.list.deleteById(scope.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    } finally {
      this.scopeToDelete.set(null);
    }
  }
}
