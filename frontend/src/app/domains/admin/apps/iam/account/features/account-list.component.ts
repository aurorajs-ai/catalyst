/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AuthenticationService,
  ColumnToggle,
  DataTable,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationsNode,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelection,
  listContainerClass,
  ManualHelpService,
  ManualService,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBuilding2,
  lucideCircleHelp,
  lucidePlus,
  lucideTag,
  lucideTarget,
  lucideUserCog2,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type IamAccount } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getAccountStandaloneColumns } from '../account.columns';
import { ACCOUNT_LIST_CONFIG } from '../data-access/account.list-config';
import { AccountListActionsCell } from './account-list-actions-cell.component';

@Component({
  imports: [
    RouterLink,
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
    HlmTooltipImports,
  ],
  providers: [
    // lucideBuilding2 / lucideTag / lucideTarget back the HlmBadgeIconCell columns in account.columns.ts;
    // flexRenderComponent resolves icons from THIS injector, not from the sidebar icon set.
    provideIcons({
      lucideBuilding2,
      lucidePlus,
      lucideTag,
      lucideTarget,
      lucideUserCog2,
      lucideCircleHelp,
    }),
    provideTranslocoScope('iam'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="iam.account.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideUserCog2"
            class="text-[1em]"
          />
          {{ t('iam.account.Title') }}
        </h1>
        <div class="flex shrink-0 items-center gap-2">
          @if (helpChapterId(); as helpId) {
            <button
              type="button"
              [attr.aria-label]="t('Help')"
              [hlmTooltip]="t('Help')"
              hlmBtn
              data-tour="iam.account.help"
              variant="ghost"
              size="icon-sm"
              position="bottom"
              (click)="manualHelp.openHelp(helpId)"
            >
              <ng-icon name="lucideCircleHelp" />
            </button>
          }
        </div>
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
            data-tour="iam.account.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.F') }} {{ t('iam.account.Account') }}</span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            data-tour="iam.account.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="accounts"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('iam.account.NoAccountsFound')"
        data-tour="iam.account.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('iam.account.Account') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: accountToDelete()?.email }) }}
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
export default class AccountListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly authentication = inject(AuthenticationService);
  private readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);
  protected readonly helpChapterId = computed(() => this.manual.chapterForRoute('/iam/account'));

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    { pagination: DataTableData<IamAccount> } | undefined;
  readonly accountToDelete = signal<IamAccount | null>(null);

  // columns
  private readonly baseColumns = getAccountStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<IamAccount>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AccountListActionsCell, {
          inputs: {
            onRequestEdit: (account: IamAccount) => this.onEdit(account),
            onRequestDelete: (account: IamAccount) => this.onDelete(account),
            onRequestImpersonate: (account: IamAccount) => this.onImpersonate(account),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Accounts' }]);
  private readonly list = useGraphqlList<IamAccount>(ACCOUNT_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<IamAccount>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relations: () => this.relations,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(account: IamAccount) {
    this.router.navigate(['/iam/account/edit', account.id]);
  }

  onDelete(account: IamAccount) {
    this.accountToDelete.set(account);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const account = this.accountToDelete();
    if (!account) return;

    try {
      await lastValueFrom(this.list.deleteById!(account.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.accountToDelete.set(null);
    }
  }

  onImpersonate(account: IamAccount) {
    // impersonate() never throws to the subscriber (a veto refusal or network error resolves
    // `false`, already toasted by GRAPHQL_ERROR_HANDLER via the Apollo error link); a successful
    // call navigates away, so there is nothing further to do here on success either.
    this.authentication.impersonate(account.id).subscribe();
  }
}
