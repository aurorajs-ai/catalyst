/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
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
  mergeCustomFieldColumns,
  queryGet,
  resolveCustomFieldFilter,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useAggregateShell,
  useBreadcrumbs,
  usePaginatedDataTable,
  type ColumnFilter,
  type CustomFieldDefinitionInput,
  type CustomFieldFilterMeta,
  type CustomFieldSearchColumn,
  type CustomFieldValueType,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideTag } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  ToolsCustomFieldDefinitionTypeEnum,
  type IamTag,
  type ToolsCustomFieldDefinition,
  type ToolsCustomFieldGroupEntity,
  type ToolsCustomFieldOption,
} from '@src/src/app/aurora.types';
// #region customizations — custom-field fusion wiring (task 6.11, add-custom-fields)
// Cross-BC frontend read of the `tools` admin GraphQL API — no HR-BRIDGES-001
// equivalent on the frontend (that rule governs backend @app/@app imports
// only); the pilot list reads the SCOPED definition/group-entity/option
// lists directly, per design.md D4 + catalyst-data-layer's fetcher pattern.
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from '@src/src/app/domains/admin/bounded-contexts/tools/custom-field-definition/data-access';
import { CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG } from '@src/src/app/domains/admin/bounded-contexts/tools/custom-field-group-entity/data-access';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from '@src/src/app/domains/admin/bounded-contexts/tools/custom-field-option/data-access';
// #endregion
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom, map, of, switchMap, tap, type Observable } from 'rxjs';
import { TAG_DETAIL_CONFIG } from '../data-access/tag.detail-config';
import { TAG_LIST_CONFIG } from '../data-access/tag.list-config';
import { getTagStandaloneColumns } from '../tag.columns';
import { TagFormComponent } from './tag-form.component';
import { TagListActionsCell } from './tag-list-actions-cell.component';

// #region customizations — custom-field fusion wiring (task 6.11, add-custom-fields)
/**
 * Discriminator this pilot registers itself under in
 * `custom_field_group_entity.entityType` — MUST match `IamTag`'s
 * `aggregateName` (cliter/iam/tag.aurora.yaml), the project's existing
 * aggregate-identity vocabulary (design.md D2).
 */
const IAM_TAG_ENTITY_TYPE = 'IamTag';

function toCustomFieldValueType(type: ToolsCustomFieldDefinitionTypeEnum): CustomFieldValueType {
  switch (type) {
    case ToolsCustomFieldDefinitionTypeEnum.NUMBER:
      return 'number';
    case ToolsCustomFieldDefinitionTypeEnum.DATE:
      return 'date';
    case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN:
      return 'boolean';
    case ToolsCustomFieldDefinitionTypeEnum.SELECT:
      return 'select';
    case ToolsCustomFieldDefinitionTypeEnum.MULTISELECT:
      return 'multiselect';
    case ToolsCustomFieldDefinitionTypeEnum.TEXT:
    default:
      return 'text';
  }
}

/**
 * Resolves the definition's label in the active data locale (data i18n, NOT
 * the transloco UI-string scope — design.md D3), falling back to the first
 * translated locale, then to the machine `key`.
 */
function toCustomFieldLabel(definition: ToolsCustomFieldDefinition, activeLang: string): string {
  const labelMap = (definition.labelI18N ?? {}) as Record<string, string>;
  const fallbackLocale = definition.translatedLocales?.[0];
  return (
    labelMap[activeLang] ??
    (fallbackLocale ? labelMap[fallbackLocale] : undefined) ??
    definition.key
  );
}

/** Same locale-with-fallback resolution as `toCustomFieldLabel`, for an option's label. */
function toOptionLabel(option: ToolsCustomFieldOption, activeLang: string): string {
  const labelMap = (option.labelI18N ?? {}) as Record<string, string>;
  const fallbackLocale = option.translatedLocales?.[0];
  return (
    labelMap[activeLang] ?? (fallbackLocale ? labelMap[fallbackLocale] : undefined) ?? option.code
  );
}

const OPTION_ELIGIBLE_TYPES: ReadonlySet<ToolsCustomFieldDefinitionTypeEnum> = new Set([
  ToolsCustomFieldDefinitionTypeEnum.SELECT,
  ToolsCustomFieldDefinitionTypeEnum.MULTISELECT,
]);

/**
 * Projects a `ToolsCustomFieldDefinition` (+ its option catalog, empty for
 * non-select/multiselect types) into the `CustomFieldDefinitionInput` shape
 * `mergeCustomFieldColumns` fuses into the list's columns. `resolveOptionIds`
 * (search + filter) and `resolveOptionLabel` (cell rendering) both do
 * CLIENT-SIDE matching against the already-loaded catalog in the active
 * locale — never a server-side join to `option.search_text` (design.md D4
 * F1).
 */
function toDefinitionInput(
  definition: ToolsCustomFieldDefinition,
  activeLang: string,
  options: ReadonlyArray<ToolsCustomFieldOption>,
): CustomFieldDefinitionInput {
  const type = toCustomFieldValueType(definition.type);
  const isOptionType = type === 'select' || type === 'multiselect';

  return {
    definitionId: definition.id,
    groupId: definition.groupId,
    key: definition.key,
    type,
    label: toCustomFieldLabel(definition, activeLang),
    searchable: definition.searchable,
    filterable: definition.filterable,
    ...(isOptionType
      ? {
          resolveOptionIds: (term: string) => {
            const needle = term.trim().toLowerCase();
            if (!needle) return [];
            return options
              .filter((o) => toOptionLabel(o, activeLang).toLowerCase().includes(needle))
              .map((o) => o.id);
          },
          resolveOptionLabel: (optionId: string) => {
            const option = options.find((o) => o.id === optionId);
            return option ? toOptionLabel(option, activeLang) : optionId;
          },
        }
      : {}),
  };
}
// #endregion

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
    HlmDialogImports,
    HlmSpinnerImports,
    TagFormComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucideTag }), provideTranslocoScope('iam')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'iam'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideTag"
            class="text-[1em]"
          />
          {{ t('iam.tag.Title') }}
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
            />
            <span class="hidden sm:inline">{{ t('New.F') }} {{ t('iam.tag.Tag') }}</span>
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
            filename="tags"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('iam.tag.NoTagsFound')"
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
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }} {{ t('iam.tag.Tag') }}
            </h3>
            <p hlmDialogDescription>{{ t('iam.tag.TagDetailsDescription') }}</p>
          </hlm-dialog-header>
          <au-tag-form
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
              [disabled]="
                form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
              "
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
            <h2 hlmAlertDialogTitle>{{ t('Delete') }} {{ t('iam.tag.Tag') }}</h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: tagToDelete()?.name }) }}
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
export default class TagListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  readonly tagToDelete = signal<IamTag | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<IamTag | null>(null);

  // columns
  private readonly baseColumns = getTagStandaloneColumns({ translator: this.transloco });

  // #region customizations — custom-field fusion wiring (task 6.11, add-custom-fields)
  // Fetches the entity-scoped custom-field groups + definitions (+ option
  // catalog for select/multiselect) and fuses them into the list end to
  // end (design.md D4): filterable/exportable/toggleable columns, cell
  // rendering (`mergeCustomFieldColumns`), the `customFieldValues` eager
  // load (`getRelationsNode`), the general search box
  // (`CustomFieldSearchColumn` descriptors), and per-column filters
  // (`resolveCustomFieldFilter`). The custom-fields CAPTURE form (submit
  // mutation `iamSubmitCustomFieldValuesTag`) is out of this task's scope
  // (6.11 is the list: read + search + filter).
  private readonly customFieldGroupIds = signal<string[]>([]);
  private readonly customFieldDefinitions = signal<CustomFieldDefinitionInput[]>([]);
  private readonly mergedColumns = computed<DataTableColumnDef<IamTag>[]>(() =>
    mergeCustomFieldColumns(
      this.baseColumns,
      this.customFieldDefinitions(),
      this.customFieldGroupIds(),
    ),
  );

  // `customFieldValues` only needs eager-loading once a synthetic column
  // actually references it — `getRelationsNode` reads each column's
  // declared `relation` (see `mergeCustomFieldColumns`), so this stays
  // `undefined` (no relations node at all) until definitions load.
  private readonly relations = () => getRelationsNode(this.mergedColumns());

  // General (free-text) search: the static column ids PLUS one
  // `CustomFieldSearchColumn` descriptor per searchable text/select/
  // multiselect definition (design.md D4 — number/date/boolean never
  // participate in an `iLike` general search).
  private readonly staticSearchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly searchColumns = (): Array<string | CustomFieldSearchColumn> => [
    ...this.staticSearchColumns,
    ...this.customFieldDefinitions()
      .filter((d) => d.searchable)
      .map((d): CustomFieldSearchColumn | undefined => {
        if (d.type === 'text')
          return { kind: 'customField', definitionId: d.definitionId, type: 'text' };
        if (d.type === 'select' || d.type === 'multiselect') {
          return {
            kind: 'customField',
            definitionId: d.definitionId,
            type: d.type,
            resolveOptionIds: d.resolveOptionIds ?? (() => []),
          };
        }
        return undefined;
      })
      .filter((d): d is CustomFieldSearchColumn => d !== undefined),
  ];

  // Per-column filters: translates the generic `ColumnFilter` the UI emits
  // into a `CustomFieldFilter` descriptor when it targets a synthetic
  // column, via a `definitionId → { type, resolveOptionIds }` lookup.
  private readonly customFieldFilterLookup = computed<ReadonlyMap<string, CustomFieldFilterMeta>>(
    () =>
      new Map(
        this.customFieldDefinitions().map((d) => [
          d.definitionId,
          { type: d.type, resolveOptionIds: d.resolveOptionIds },
        ]),
      ),
  );
  private readonly resolveFilter = (filter: ColumnFilter) =>
    resolveCustomFieldFilter(filter, this.customFieldFilterLookup());

  private loadCustomFieldColumns(): void {
    const groupEntityConfig = CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG;
    queryGet<ToolsCustomFieldGroupEntity>(
      groupEntityConfig.queryGet,
      groupEntityConfig.getKey,
      groupEntityConfig.fields,
      { query: { where: { entityType: { eq: IAM_TAG_ENTITY_TYPE } } } },
    )
      .pipe(
        tap((groupEntities) => {
          const groupIds = [...new Set(groupEntities.map((entity) => entity.groupId))];
          this.customFieldGroupIds.set(groupIds);
        }),
        switchMap(() => {
          const groupIds = this.customFieldGroupIds();
          return groupIds.length === 0 ? of([]) : this.fetchCustomFieldDefinitions(groupIds);
        }),
      )
      .subscribe((definitions) => {
        this.customFieldDefinitions.set(definitions);
        // The initial page (router resolver) was fetched before these
        // definitions were known, so it carries no `customFieldValues` —
        // refetch the current page now that the relation can be requested.
        if (definitions.length > 0) void this.paginated.refetch();
      });
  }

  /** Definitions for the given groups, each equipped with its option catalog (select/multiselect only). */
  private fetchCustomFieldDefinitions(
    groupIds: string[],
  ): Observable<CustomFieldDefinitionInput[]> {
    const definitionConfig = CUSTOM_FIELD_DEFINITION_LIST_CONFIG;
    const activeLang = this.transloco.getActiveLang();

    return queryGet<ToolsCustomFieldDefinition>(
      definitionConfig.queryGet,
      definitionConfig.getKey,
      definitionConfig.fields,
      { query: { where: { groupId: { in: groupIds } } } },
    ).pipe(
      switchMap((definitions) => {
        const optionEligibleIds = definitions
          .filter((d) => OPTION_ELIGIBLE_TYPES.has(d.type))
          .map((d) => d.id);
        if (optionEligibleIds.length === 0) {
          return of(definitions.map((d) => toDefinitionInput(d, activeLang, [])));
        }

        const optionConfig = CUSTOM_FIELD_OPTION_LIST_CONFIG;
        return queryGet<ToolsCustomFieldOption>(
          optionConfig.queryGet,
          optionConfig.getKey,
          optionConfig.fields,
          { query: { where: { definitionId: { in: optionEligibleIds } } } },
        ).pipe(
          map((options) => {
            const optionsByDefinition = new Map<string, ToolsCustomFieldOption[]>();
            for (const option of options) {
              const list = optionsByDefinition.get(option.definitionId) ?? [];
              list.push(option);
              optionsByDefinition.set(option.definitionId, list);
            }
            return definitions.map((d) =>
              toDefinitionInput(d, activeLang, optionsByDefinition.get(d.id) ?? []),
            );
          }),
        );
      }),
    );
  }
  // #endregion

  protected readonly filterableColumns = () => getFilterableColumns(this.mergedColumns());
  protected readonly exportableColumns = () => getExportableColumns(this.mergedColumns());
  protected readonly toggleableColumns = () => getToggleableColumns(this.mergedColumns());
  protected readonly columns = (): DataTableColumnDef<IamTag>[] => [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(TagListActionsCell, {
          inputs: {
            onRequestEdit: (tag: IamTag) => this.onEdit(tag),
            onRequestDelete: (tag: IamTag) => this.onDelete(tag),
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
    ...this.mergedColumns(),
  ];

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.Tags' }]);
  readonly shell = useAggregateShell<IamTag>({
    listConfig: TAG_LIST_CONFIG,
    detailConfig: TAG_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<IamTag>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    resolveFilter: this.resolveFilter,
    relations: this.relations,
    defaultPageSize: DEFAULT_PAGE_SIZE,
  });

  constructor() {
    const seed = this.route.snapshot.data['pagination'] as DataTableData<IamTag> | undefined;
    if (seed) this.paginated.seed(seed);
    this.loadCustomFieldColumns();
  }

  // ─── methods ────────────────────────────────────────────────

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(tag: IamTag) {
    const obj = await this.shell.fetchForEdit(tag.id);
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: IamTag) {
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

  onDelete(tag: IamTag) {
    this.tagToDelete.set(tag);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const tag = this.tagToDelete();
    if (!tag) return;

    try {
      await lastValueFrom(this.shell.list.deleteById(tag.id));
      toast.success(
        `${this.transloco.translate('Deleted.F')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.tagToDelete.set(null);
    }
  }
}
