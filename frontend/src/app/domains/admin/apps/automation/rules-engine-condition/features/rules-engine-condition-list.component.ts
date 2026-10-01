/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { Component, computed, inject, input, signal, viewChild, type OnInit } from '@angular/core';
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
import { lucideListFilter, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type AutomationRulesEngineCondition,
  type AutomationRulesEngineField,
  type AutomationRulesEngineOperator,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { RULES_ENGINE_CONDITION_DETAIL_CONFIG } from '../data-access/rules-engine-condition.detail-config';
import { RULES_ENGINE_CONDITION_LIST_CONFIG } from '../data-access/rules-engine-condition.list-config';
import {
  getRulesEngineConditionEmbedColumns,
  getRulesEngineConditionStandaloneColumns,
} from '../rules-engine-condition.columns';
import { RulesEngineConditionFormEmbedComponent } from './rules-engine-condition-form-embed.component';
import { RulesEngineConditionFormComponent } from './rules-engine-condition-form.component';
import { RulesEngineConditionListActionsCell } from './rules-engine-condition-list-actions-cell.component';

@Component({
  selector: 'au-rules-engine-condition-list',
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
    HlmSpinnerImports,
    RulesEngineConditionFormComponent,
    RulesEngineConditionFormEmbedComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideListFilter }), provideTranslocoScope('automation')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      [class]="containerClass()"
    >
      @if (mode() === 'standalone') {
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideListFilter"
              class="text-[1em]"
            />
            {{ t('automation.rules-engine-condition.Title') }}
          </h1>
        </div>
      }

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
              {{ t('New.F') }} {{ t('automation.rules-engine-condition.RulesEngineCondition') }}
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
            filename="rules-engine-conditions"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('automation.rules-engine-condition.NoRulesEngineConditionsFound')"
        [surface]="surface()"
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
          class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('automation.rules-engine-condition.RulesEngineCondition') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('automation.rules-engine-condition.RulesEngineConditionDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-rules-engine-condition-form-embed
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [parentValue]="parentFilter()?.value ?? ''"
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
                form="rules-engine-condition-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-rules-engine-condition-form
              #form
              [initial]="dialogInitial()"
              [mode]="dialogMode()"
              [fieldOptions]="fieldOptions()"
              [operatorOptions]="operatorOptions()"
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
                form="rules-engine-condition-form"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          }
        </hlm-dialog-content>
      </hlm-dialog>

      <!-- Delete confirmation dialog -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('Delete') }} {{ t('automation.rules-engine-condition.RulesEngineCondition') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: rulesEngineConditionToDelete()?.fieldId }) }}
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
export default class RulesEngineConditionListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as {
          pagination: DataTableData<AutomationRulesEngineCondition>;
          fieldOptions: AutomationRulesEngineField[];
          operatorOptions: AutomationRulesEngineOperator[];
        });
  readonly rulesEngineConditionToDelete = signal<AutomationRulesEngineCondition | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<AutomationRulesEngineCondition | null>(null);
  readonly fieldOptions = signal<AutomationRulesEngineField[]>(
    this.dataResolved?.fieldOptions ?? [],
  );
  readonly operatorOptions = signal<AutomationRulesEngineOperator[]>(
    this.dataResolved?.operatorOptions ?? [],
  );

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getRulesEngineConditionEmbedColumns({ translator: this.transloco })
      : getRulesEngineConditionStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns: DataTableColumnDef<AutomationRulesEngineCondition>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(RulesEngineConditionListActionsCell, {
          inputs: {
            onRequestEdit: (rulesEngineCondition: AutomationRulesEngineCondition) =>
              this.onEdit(rulesEngineCondition),
            onRequestDelete: (rulesEngineCondition: AutomationRulesEngineCondition) =>
              this.onDelete(rulesEngineCondition),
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
    { translation: 'navigation.RulesEngineConditions' },
  ]);
  readonly shell = useAggregateShell<AutomationRulesEngineCondition>({
    listConfig: RULES_ENGINE_CONDITION_LIST_CONFIG,
    detailConfig: RULES_ENGINE_CONDITION_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<AutomationRulesEngineCondition>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    constraint: () => {
      const pf = this.parentFilter();
      // Bare scalar equality is not valid DSL: the whitelist validator requires
      // the `{ eq: ... }` leaf.
      return pf ? { [pf.field]: { eq: pf.value } } : null;
    },
    relations: () => this.relations,
  });

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  ngOnInit(): void {
    // Embed mode has no route resolver — refetch on init.
    if (this.mode() === 'embed') {
      void this.paginated.refetch();
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(rulesEngineCondition: AutomationRulesEngineCondition) {
    const obj = await this.shell.fetchForEdit(rulesEngineCondition.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: AutomationRulesEngineCondition) {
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

  onDelete(rulesEngineCondition: AutomationRulesEngineCondition) {
    this.rulesEngineConditionToDelete.set(rulesEngineCondition);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const rulesEngineCondition = this.rulesEngineConditionToDelete();
    if (!rulesEngineCondition) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(rulesEngineCondition.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.rulesEngineConditionToDelete.set(null);
    }
  }
}
