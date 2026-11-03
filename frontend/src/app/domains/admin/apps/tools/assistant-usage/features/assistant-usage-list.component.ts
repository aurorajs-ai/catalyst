/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage.aurora.yaml
 */
import { Component, computed, inject } from '@angular/core';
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
import { lucideActivity, lucideCircleHelp } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type ToolsAssistantUsage } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { getAssistantUsageStandaloneColumns } from '../assistant-usage.columns';
import { ASSISTANT_USAGE_LIST_CONFIG } from '../data-access/assistant-usage.list-config';
import { AssistantUsageListActionsCell } from './assistant-usage-list-actions-cell.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmButtonImports,
    HlmTooltipImports,
  ],
  providers: [provideIcons({ lucideActivity, lucideCircleHelp }), provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideActivity"
            class="text-[1em]"
          />
          {{ t('tools.assistant-usage.Title') }}
        </h1>
        <div class="flex shrink-0 items-center gap-2">
          @if (helpChapterId(); as helpId) {
            <button
              type="button"
              [attr.aria-label]="t('Help')"
              [hlmTooltip]="t('Help')"
              hlmBtn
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
            filename="assistant-usages"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('tools.assistant-usage.NoAssistantUsagesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />
    </div>
  `,
})
export default class AssistantUsageListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);
  protected readonly helpChapterId = computed(() =>
    this.manual.chapterForRoute('/tools/assistant-usage'),
  );

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state

  // columns
  private readonly baseColumns = getAssistantUsageStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsAssistantUsage>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AssistantUsageListActionsCell, {
          inputs: {},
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
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.AssistantUsages' }]);
  private readonly list = useGraphqlList<ToolsAssistantUsage>(ASSISTANT_USAGE_LIST_CONFIG);
  protected readonly paginated = usePaginatedDataTable<ToolsAssistantUsage>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as
      DataTableData<ToolsAssistantUsage> | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // ─── methods ────────────────────────────────────────────────
}
