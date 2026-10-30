/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage-policy.aurora.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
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
  useAggregateShell,
  useAsyncSearchList,
  useBreadcrumbs,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleHelp, lucideGauge, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type IamRole, type ToolsAssistantUsagePolicy } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { ROLE_LIST_CONFIG } from '../../../iam/role/data-access/role.list-config';
import { getRoleStandaloneColumns } from '../../../iam/role/role.columns';
import { getAssistantUsagePolicyStandaloneColumns } from '../assistant-usage-policy.columns';
import { ASSISTANT_USAGE_POLICY_DETAIL_CONFIG } from '../data-access/assistant-usage-policy.detail-config';
import { ASSISTANT_USAGE_POLICY_LIST_CONFIG } from '../data-access/assistant-usage-policy.list-config';
import { AssistantUsagePolicyFormComponent } from './assistant-usage-policy-form.component';
import { AssistantUsagePolicyListActionsCell } from './assistant-usage-policy-list-actions-cell.component';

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
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmTooltipImports,
    HlmDialogImports,
    HlmSpinnerImports,
    AssistantUsagePolicyFormComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideGauge, lucideCircleHelp }),
    provideTranslocoScope('tools'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideGauge"
            class="text-[1em]"
          />
          {{ t('tools.assistant-usage-policy.Title') }}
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
          <button
            hlmBtn
            size="sm"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.F') }} {{ t('tools.assistant-usage-policy.AssistantUsagePolicy') }}
            </span>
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
            filename="assistant-usage-policies"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('tools.assistant-usage-policy.NoAssistantUsagePoliciesFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] w-[min(92vw,28rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('tools.assistant-usage-policy.AssistantUsagePolicy') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('tools.assistant-usage-policy.AssistantUsagePolicyDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          <au-assistant-usage-policy-form
            #form
            [initial]="dialogInitial()"
            [mode]="dialogMode()"
            [roleOptions]="role.options()"
            [roleLoading]="role.loading()"
            (roleSearch)="role.onSearch($event)"
            (roleLoadMore)="role.onLoadMore()"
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
              form="assistant-usage-policy-form"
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
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('tools.assistant-usage-policy.AssistantUsagePolicy') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: assistantUsagePolicyToDelete()?.id }) }}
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
export default class AssistantUsagePolicyListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);
  protected readonly helpChapterId = computed(() =>
    this.manual.chapterForRoute('/tools/assistant-usage-policy'),
  );

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<ToolsAssistantUsagePolicy>;
        roleOptions: IamRole[];
      }
    | undefined;
  readonly assistantUsagePolicyToDelete = signal<ToolsAssistantUsagePolicy | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<ToolsAssistantUsagePolicy | null>(null);
  protected readonly role = useAsyncSearchList<IamRole>({
    listConfig: ROLE_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(getRoleStandaloneColumns({ translator: this.transloco })),
    initial: this.dataResolved?.roleOptions ?? [],
  });

  // columns
  private readonly baseColumns = getAssistantUsagePolicyStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<ToolsAssistantUsagePolicy>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(AssistantUsagePolicyListActionsCell, {
          inputs: {
            onRequestEdit: (assistantUsagePolicy: ToolsAssistantUsagePolicy) =>
              this.onEdit(assistantUsagePolicy),
            onRequestDelete: (assistantUsagePolicy: ToolsAssistantUsagePolicy) =>
              this.onDelete(assistantUsagePolicy),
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
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AssistantUsagePolicies' },
  ]);
  readonly shell = useAggregateShell<ToolsAssistantUsagePolicy>({
    listConfig: ASSISTANT_USAGE_POLICY_LIST_CONFIG,
    detailConfig: ASSISTANT_USAGE_POLICY_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<ToolsAssistantUsagePolicy>({
    paginate: (input) => this.shell.list.paginate(input),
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

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(assistantUsagePolicy: ToolsAssistantUsagePolicy) {
    const obj = await this.shell.fetchForEdit(assistantUsagePolicy.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: ToolsAssistantUsagePolicy) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(assistantUsagePolicy: ToolsAssistantUsagePolicy) {
    this.assistantUsagePolicyToDelete.set(assistantUsagePolicy);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const assistantUsagePolicy = this.assistantUsagePolicyToDelete();
    if (!assistantUsagePolicy) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(assistantUsagePolicy.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.assistantUsagePolicyToDelete.set(null);
    }
  }
}
