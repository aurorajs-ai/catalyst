/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ColumnToggleComponent,
  DataTableComponent,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationIncludes,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelectionComponent,
  listContainerClass,
  RowSelectionComponent,
  TableExportComponent,
  TableFiltersComponent,
  TablePaginationComponent,
  TableSearchComponent,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHash, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { type OAuthAccessToken } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAccessTokenStandaloneColumns } from '../access-token.columns';
import { ACCESS_TOKEN_LIST_CONFIG } from '../data-access/access-token.list-config';
import { AccessTokenListActionsCell } from './access-token-list-actions-cell.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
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
  ],
  providers: [provideIcons({ lucidePlus, lucideHash }), provideTranslocoScope('o-auth')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'o-auth'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideHash"
            class="text-[1em]"
          />
          {{ t('o-auth.access-token.Title') }}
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
              {{ t('New.M') }} {{ t('o-auth.access-token.AccessToken') }}
            </span>
          </a>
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
            filename="access-tokens"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('o-auth.access-token.NoAccessTokensFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('o-auth.access-token.AccessToken') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: accessTokenToDelete()?.name }) }}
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
export default class AccessTokenListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly accessTokenToDelete = signal<OAuthAccessToken | null>(null);

  // columns
  private readonly baseColumns = getAccessTokenStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relationIncludes = getRelationIncludes(this.baseColumns);
  protected readonly columns: DataTableColumnDef<OAuthAccessToken>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AccessTokenListActionsCell, {
          inputs: {
            onRequestEdit: (accessToken: OAuthAccessToken) => this.onEdit(accessToken),
            onRequestDelete: (accessToken: OAuthAccessToken) => this.onDelete(accessToken),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.AccessTokens' }]);
  private readonly list = useGraphqlList<OAuthAccessToken>(ACCESS_TOKEN_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<OAuthAccessToken>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relationIncludes: () => (this.relationIncludes.length > 0 ? this.relationIncludes : []),
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      | DataTableData<OAuthAccessToken>
      | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(accessToken: OAuthAccessToken) {
    this.router.navigate(['/o-auth/access-token/edit', accessToken.id]);
  }

  onDelete(accessToken: OAuthAccessToken) {
    this.accessTokenToDelete.set(accessToken);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const accessToken = this.accessTokenToDelete();
    if (!accessToken) return;

    try {
      await lastValueFrom(this.list.deleteById(accessToken.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.accessTokenToDelete.set(null);
    }
  }
}
