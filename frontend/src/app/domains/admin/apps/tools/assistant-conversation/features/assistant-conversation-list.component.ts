/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  auroraRenderComponent,
  buildWorkingStateMetadata,
  ColumnToggle,
  CurrentAccountService,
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
import { lucideMessagesSquare } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';
import { getAssistantConversationStandaloneColumns } from '../assistant-conversation.columns';
import { ASSISTANT_CONVERSATION_LIST_CONFIG } from '../data-access/assistant-conversation.list-config';
import { AssistantCaseActionsCell } from '../ui/assistant-case-actions-cell.component';
import { AssistantCaseDialogComponent } from '../ui/assistant-case-dialog.component';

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
    HlmButtonImports,
    AssistantCaseDialogComponent,
  ],
  providers: [provideIcons({ lucideMessagesSquare }), provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="tools.assistant-conversation.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideMessagesSquare"
            class="text-[1em]"
          />
          {{ t('tools.assistant-conversation.Title') }}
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
          <au-table-filters
            [columns]="filterableColumns()"
            [value]="paginated.filters.value()"
            data-tour="tools.assistant-conversation.filter"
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
            filename="assistant-conversations"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('tools.assistant-conversation.NoAssistantConversationsFound')"
        data-tour="tools.assistant-conversation.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <au-assistant-case-dialog [(turn)]="toCase" />
    </div>
  `,
})
export default class AssistantConversationListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  protected readonly toCase = signal<ToolsAssistantConversation | null>(null);

  // permissions: the case is made from a turn, and belongs to the cases of the agent
  private readonly account = inject(CurrentAccountService);
  private readonly canCreateCase =
    this.account.hasPermission('tools.assistantConversation.get') &&
    this.account.hasPermission('tools.agentCase.load');

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'tools.assistantConversation.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsAssistantConversation> | undefined;
        workingState: ResolvedWorkingState;
      }
    | undefined;

  // columns
  private readonly baseColumns = getAssistantConversationStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsAssistantConversation>[] = [
    {
      id: 'select',
      sticky: 'left',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => auroraRenderComponent(HeadSelection),
      cell: () => auroraRenderComponent(RowSelection),
    },
    ...this.baseColumns,
    ...(this.canCreateCase ? [this.caseActionsColumn()] : []),
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AssistantConversations' },
  ]);
  private readonly list = useGraphqlList<ToolsAssistantConversation>(
    ASSISTANT_CONVERSATION_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<ToolsAssistantConversation>({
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
  private caseActionsColumn(): DataTableColumnDef<ToolsAssistantConversation> {
    return {
      id: 'actions',
      sticky: 'right',
      size: 48,
      enableHiding: false,
      enableSorting: false,
      header: () => '',
      cell: () =>
        auroraRenderComponent(AssistantCaseActionsCell, {
          inputs: {
            onRequestCase: (turn: ToolsAssistantConversation) => this.toCase.set(turn),
          },
        }),
    };
  }
}
