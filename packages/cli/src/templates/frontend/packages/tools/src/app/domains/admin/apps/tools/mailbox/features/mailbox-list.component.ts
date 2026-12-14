/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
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
import { lucideMailbox, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { MAILBOX_LIST_CONFIG } from '../data-access/mailbox.list-config';
import { getMailboxStandaloneColumns } from '../mailbox.columns';
import { MailboxListActionsCell } from './mailbox-list-actions-cell.component';
import { MailboxTestOutboundDialogComponent } from './mailbox-test-outbound-dialog.component';
import { useMailboxConnectionTests } from './use-mailbox-connection-tests';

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
    MailboxTestOutboundDialogComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideMailbox }), provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="tools.mailbox.header"
      >
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideMailbox"
              class="text-[1em]"
            />
            {{ t('tools.mailbox.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('tools.mailbox.Subtitle') }}</p>
        </div>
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
            data-tour="tools.mailbox.main-action"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('New.M') }} {{ t('tools.mailbox.Mailbox') }}</span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="tools.mailbox.filter"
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
            filename="mailboxes"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('tools.mailbox.NoMailboxesFound')"
        data-tour="tools.mailbox.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- #region customizations -->
      <au-mailbox-test-outbound-dialog
        [(open)]="outboundTestOpen"
        (confirmed)="onConfirmTestOutbound($event)"
      />
      <!-- #endregion customizations -->

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('tools.mailbox.Mailbox') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: mailboxToDelete()?.name }) }}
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
export default class MailboxListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'tools.mailbox.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsMailbox> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;
  readonly mailboxToDelete = signal<ToolsMailbox | null>(null);

  // #region customizations
  protected readonly outboundTestOpen = signal(false);
  private readonly mailboxToTest = signal<ToolsMailbox | null>(null);
  // #endregion customizations

  // columns
  private readonly baseColumns = getMailboxStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsMailbox>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(MailboxListActionsCell, {
          inputs: {
            onRequestEdit: (mailbox: ToolsMailbox) => this.onEdit(mailbox),
            onRequestDelete: (mailbox: ToolsMailbox) => this.onDelete(mailbox),
            onRequestTestInbound: (mailbox: ToolsMailbox) => this.onTestInbound(mailbox),
            onRequestTestOutbound: (mailbox: ToolsMailbox) => this.onTestOutbound(mailbox),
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Mailboxes' }]);
  private readonly list = useGraphqlList<ToolsMailbox>(MAILBOX_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<ToolsMailbox>({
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

  // #region customizations
  // The statuses a test moves are re-read with the page, so the row shows the new ones.
  private readonly connectionTests = useMailboxConnectionTests({
    onTested: () => this.paginated.refetch(),
  });
  // #endregion customizations

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onEdit(mailbox: ToolsMailbox) {
    this.router.navigate(['/tools/mailbox/edit', mailbox.id]);
  }

  // #region customizations
  onTestInbound(mailbox: ToolsMailbox) {
    void this.connectionTests.testInbound(mailbox.id);
  }

  onTestOutbound(mailbox: ToolsMailbox) {
    this.mailboxToTest.set(mailbox);
    this.outboundTestOpen.set(true);
  }

  onConfirmTestOutbound(recipient: string) {
    const mailbox = this.mailboxToTest();
    if (!mailbox) return;
    void this.connectionTests.testOutbound(mailbox.id, recipient);
  }
  // #endregion customizations

  onDelete(mailbox: ToolsMailbox) {
    this.mailboxToDelete.set(mailbox);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const mailbox = this.mailboxToDelete();
    if (!mailbox) return;

    try {
      await lastValueFrom(this.list.deleteById!(mailbox.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.mailboxToDelete.set(null);
    }
  }
}
