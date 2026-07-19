/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  ColumnToggle,
  CustomFieldCaptureForm,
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
  type CustomFieldCaptureDefinition,
  type CustomFieldCaptureGroup,
  type CustomFieldDefinitionInput,
  type CustomFieldFilterMeta,
  type CustomFieldSearchColumn,
  type CustomFieldValueRow,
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
  type ToolsCustomFieldGroup,
  type ToolsCustomFieldOption,
} from '@src/src/app/aurora.types';
// #region customizations — custom-field fusion wiring (task 6.11, add-custom-fields)
// Cross-BC frontend read of the `tools` admin GraphQL API — no HR-BRIDGES-001
// equivalent on the frontend (that rule governs backend @app/@app imports
// only); shared with the custom-field CAPTURE form wiring via
// `fetchCustomFieldCatalog`, per design.md D4 + catalyst-data-layer's
// fetcher pattern.
import { fetchCustomFieldCatalog } from '@src/src/app/domains/admin/apps/tools/custom-field-definition/data-access';
// #endregion
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { TAG_DETAIL_CONFIG } from '../data-access/tag.detail-config';
import { TAG_LIST_CONFIG } from '../data-access/tag.list-config';
// #region customizations — custom-field capture form wiring (custom-field capture form pilot)
import {
  isSaveDisabled,
  resolveCustomFieldSubmission,
} from '../data-access/tag-custom-field-save-gate';
import { mutateSubmitCustomFieldValuesTag } from '../data-access/tag-submit-custom-field-values.fetcher';
// #endregion
import { getTagStandaloneColumns } from '../tag.columns';
import { TagFormComponent } from './tag-form.component';
import { TagListActionsCell } from './tag-list-actions-cell.component';

// #region customizations — custom-field fusion wiring (task 6.11, add-custom-fields)
/**
 * Discriminator this pilot registers itself under — MUST match `IamTag`'s
 * `aggregateName` (cliter/iam/tag.aurora.yaml), the project's existing
 * aggregate-identity vocabulary. Resolved against
 * `custom_field_group.entityTypes` via array-contains
 * (remodel-custom-field-group-association, design.md D2 — replaces the
 * retired `custom_field_group_entity` pivot).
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
 * Resolves a data-i18n label (data i18n, NOT the transloco UI-string scope — design.md D3) in the
 * active locale, falling back to the first translated locale, then to a machine identifier
 * (`key`/`code`). Shared by the three label resolvers below (definition/option/group) so the
 * locale-with-fallback logic lives in exactly one place.
 */
function resolveLocalizedLabel(
  labelI18N: unknown,
  translatedLocales: ReadonlyArray<string> | null | undefined,
  activeLang: string,
  fallback: string,
): string {
  const labelMap = (labelI18N ?? {}) as Record<string, string>;
  const fallbackLocale = translatedLocales?.[0];
  return (
    labelMap[activeLang] ?? (fallbackLocale ? labelMap[fallbackLocale] : undefined) ?? fallback
  );
}

/** Resolves the definition's label in the active data locale (see `resolveLocalizedLabel`). */
function toCustomFieldLabel(definition: ToolsCustomFieldDefinition, activeLang: string): string {
  return resolveLocalizedLabel(
    definition.labelI18N,
    definition.translatedLocales,
    activeLang,
    definition.key,
  );
}

/** Same locale-with-fallback resolution as `toCustomFieldLabel`, for an option's label. */
function toOptionLabel(option: ToolsCustomFieldOption, activeLang: string): string {
  return resolveLocalizedLabel(option.labelI18N, option.translatedLocales, activeLang, option.code);
}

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

// #region customizations — custom-field capture form wiring (custom-field capture form pilot)
/** Same locale-with-fallback resolution as `toCustomFieldLabel`, for a group's section label. */
function toCustomFieldGroupLabel(group: ToolsCustomFieldGroup, activeLang: string): string {
  return resolveLocalizedLabel(group.labelI18n, group.translatedLocales, activeLang, group.code);
}

/**
 * Projects the catalog into `CustomFieldCaptureGroup[]` — the shape
 * `<au-custom-field-capture-form>` renders. Unlike `toDefinitionInput` (list
 * columns), the capture form needs the FULL option catalog (not a resolver)
 * and the group's own label/sort, so this reads `definition.group` (already
 * eager-loaded by `CUSTOM_FIELD_DEFINITION_LIST_CONFIG.fields`) rather than
 * a separate group-entity fetch.
 */
function toCustomFieldCaptureGroups(
  entries: ReadonlyArray<{
    readonly definition: ToolsCustomFieldDefinition;
    readonly options: ReadonlyArray<ToolsCustomFieldOption>;
  }>,
  activeLang: string,
): CustomFieldCaptureGroup[] {
  const groupsById = new Map<
    string,
    {
      label: string;
      icon: string | null;
      sort: number | null;
      definitions: CustomFieldCaptureDefinition[];
    }
  >();

  for (const { definition, options } of entries) {
    const groupId = definition.groupId;
    if (!groupsById.has(groupId)) {
      const group = definition.group ?? null;
      groupsById.set(groupId, {
        label: group ? toCustomFieldGroupLabel(group, activeLang) : groupId,
        icon: group?.icon ?? null,
        sort: group?.sort ?? null,
        definitions: [],
      });
    }

    groupsById.get(groupId)?.definitions.push({
      definitionId: definition.id,
      type: toCustomFieldValueType(definition.type),
      label: toCustomFieldLabel(definition, activeLang),
      required: definition.required,
      scale: definition.scale,
      options: options.map((option) => ({
        id: option.id,
        label: toOptionLabel(option, activeLang),
      })),
    });
  }

  return [...groupsById.entries()]
    .map(([groupId, group]) => ({ groupId, ...group }))
    .sort((a, b) => (a.sort ?? Infinity) - (b.sort ?? Infinity));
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
    // #region customizations — custom-field capture form wiring (custom-field capture form pilot)
    CustomFieldCaptureForm,
    // #endregion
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
          <!-- #region customizations — custom-field capture form wiring (custom-field capture form pilot) -->
          <au-custom-field-capture-form
            #customFields
            [groups]="customFieldCaptureGroups()"
            [values]="dialogCustomFieldValues()"
          />
          <!-- #endregion -->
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
                isSaveDisabled({
                  mode: dialogMode(),
                  entityInvalid: form.signalForm().invalid(),
                  entityDirty: form.signalForm().dirty(),
                  customFieldsValid: customFields.valid(),
                  customFieldsDirty: customFields.dirty(),
                  customFieldCatalogLoading: customFieldCatalogLoading(),
                  saving: shell.loading() || submitting(),
                })
              "
              form="tag-form"
              hlmBtn
            >
              @if (shell.loading() || submitting()) {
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
  // #region customizations — custom-field capture form wiring (fix for code-review finding #1)
  // Captured here (field initializer = valid injection context) so `onDialogSave` — an async
  // event handler, NOT an injection context — can still call `inject(Apollo)`-based fetchers via
  // `runInInjectionContext`. Same pattern as `useGraphqlCreate`'s `create()`.
  private readonly injector = inject(Injector);
  // #endregion

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);
  // #region customizations — custom-field capture form wiring (custom-field capture form pilot)
  private readonly customFieldsRef = viewChild(CustomFieldCaptureForm);
  // #endregion

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // template helpers (imported pure functions, exposed for the template to call)
  // #region customizations — custom-field capture form orchestration (fixes #3/#4/#8)
  protected readonly isSaveDisabled = isSaveDisabled;
  // #endregion

  // state
  readonly tagToDelete = signal<IamTag | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<IamTag | null>(null);
  // #region customizations — custom-field capture form wiring (surgical fix round 3, #0)
  // Seeded from `dialogInitial()?.customFieldValues` — the `IamTag.customFieldValues` relation
  // field now returns the tag's REAL persisted values (`IamTagCustomFieldValueResolver` forwards
  // the eager-loaded rows), so `onEdit` requests that relation on the findById fetch and reads it
  // straight off the aggregate. The parallel `iamGetCustomFieldValuesTag` get-op workaround the
  // previous round added was removed once the relation path became correct.
  readonly dialogCustomFieldValues = signal<CustomFieldValueRow[]>([]);
  // #endregion
  // #region customizations — custom-field capture form orchestration (surgical fix round 3, #1)
  // In-flight guard covering the WHOLE save operation (entity mutation + the separate
  // custom-field values submit that bypasses `shell.loading()` via `inject(Apollo)`). Without it,
  // a second click during the values-submit phase would re-run `onDialogSave` and create a
  // duplicate tag (on CREATE) — `shell.loading()` alone only covers the entity mutation.
  protected readonly submitting = signal(false);
  // #endregion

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
  // #region customizations — custom-field capture form wiring (custom-field capture form pilot)
  protected readonly customFieldCaptureGroups = signal<CustomFieldCaptureGroup[]>([]);
  // #endregion
  // #region customizations — custom-field capture form orchestration (fix for code-review finding #4)
  // Starts `true` (not `false`): the catalog fetch is async and the capture form's `groups()`
  // starts empty, which reads as "trivially valid" (zero definitions, zero `required`
  // violations). Gates the Save button (`isSaveDisabled`) until the FIRST resolution of this
  // fetch — success or error — so a "Nuevo" dialog opened and saved before the catalog resolves
  // never silently skips a `required` custom field that simply had not rendered yet.
  protected readonly customFieldCatalogLoading = signal(true);
  // #endregion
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

  // Shared with the custom-field CAPTURE form wiring on this same pilot
  // (au-tag-form's embedded `<au-custom-field-capture-form>` sections) —
  // both consumers fetch the SAME catalog via `fetchCustomFieldCatalog` and
  // map it to their own shape (this list needs `CustomFieldDefinitionInput`
  // with search/filter resolvers; the capture form needs the full option
  // catalog grouped by `custom_field_group`).
  private loadCustomFieldColumns(): void {
    fetchCustomFieldCatalog(IAM_TAG_ENTITY_TYPE).subscribe({
      next: (catalog) => {
        const activeLang = this.transloco.getActiveLang();
        this.customFieldGroupIds.set([...catalog.groupIds]);
        this.customFieldDefinitions.set(
          catalog.entries.map((entry) =>
            toDefinitionInput(entry.definition, activeLang, entry.options),
          ),
        );
        this.customFieldCaptureGroups.set(toCustomFieldCaptureGroups(catalog.entries, activeLang));
        // The initial page (router resolver) was fetched before these
        // definitions were known, so it carries no `customFieldValues` —
        // refetch the current page now that the relation can be requested.
        if (catalog.entries.length > 0) void this.paginated.refetch();
        // #region customizations — fix for code-review finding #4
        this.customFieldCatalogLoading.set(false);
        // #endregion
      },
      // #region customizations — fix for code-review finding #4
      // A failed catalog fetch must NOT permanently disable the Save button — fail OPEN (no
      // custom-field groups known) rather than leave every Tag un-editable.
      error: () => this.customFieldCatalogLoading.set(false),
      // #endregion
    });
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
    // #region customizations — custom-field capture form wiring (fix for code-review finding #2)
    this.dialogCustomFieldValues.set([]);
    // #endregion
    this.dialogOpen.set(true);
  }

  async onEdit(tag: IamTag) {
    // #region customizations — custom-field capture form wiring (surgical fix round 3, #0)
    // Request the `customFieldValues` relation on the edit fetch so the aggregate comes back with
    // the tag's REAL persisted values eager-loaded (GraphQL field selection alone does NOT trigger
    // the eager-load — the DSL `relations` block must ask for it). The `IamTag.customFieldValues`
    // field resolver forwards those loaded rows, so `onEdit` seeds the capture form straight off
    // the aggregate — no parallel get-op. If the fetch could not fail-open before (the removed
    // await on the get-op made the whole dialog fail-closed on a values error), it now can't:
    // an absent relation just yields `[]`.
    const obj = await this.shell.fetchForEdit(tag.id, {
      constraint: { relations: { customFieldValues: true } },
    });
    this.dialogInitial.set(obj);
    this.dialogCustomFieldValues.set(obj.customFieldValues ?? []);
    // #endregion
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: IamTag) {
    // #region customizations — custom-field capture form orchestration (surgical fix round 3, #1)
    // Single in-flight guard for the WHOLE operation (entity mutation + values submit). A second
    // click while the values submit is in flight (a phase `shell.loading()` does NOT cover) would
    // otherwise re-enter and create a duplicate tag on CREATE.
    if (this.submitting()) return;
    this.submitting.set(true);
    try {
      await this.runDialogSave(value);
    } finally {
      this.submitting.set(false);
    }
    // #endregion
  }

  private async runDialogSave(value: IamTag) {
    const mode = this.dialogMode();

    try {
      await this.shell.save(value, mode);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
      return;
    }

    // #region customizations — custom-field capture form wiring (custom-field capture form pilot)
    // NON-atomic by design (design.md / task brief): on CREATE the tag must
    // exist first to get its id; `create()`'s auto-generated UUID is
    // recovered from `shell.detail.lastPayload()` (set by `mutateCreate`
    // BEFORE the id is known to the caller) rather than threading a return
    // value through `useAggregateShell.save()`. On EDIT, `value.id` is
    // already the tag's id.
    //
    // Fix for code-review finding #3: the Tag entity above is ALWAYS saved once its OWN form is
    // valid — an invalid/incomplete custom-field value never blocks that. Fix for finding #8:
    // the mutation only fires when the entity actually has associated custom-field groups.
    const customFields = this.customFieldsRef();
    const decision = resolveCustomFieldSubmission({
      hasGroups: (customFields?.groups().length ?? 0) > 0,
      valid: customFields?.valid() ?? true,
    });

    if (decision === 'blocked') {
      // The Tag WAS saved above — this only skips the values submission. Surface it as a
      // warning instead of the generic success toast so the user knows to go back and fix them.
      toast.error(`${this.transloco.translate('iam.tag.CustomFieldValuesInvalid')}`);
      this.dialogOpen.set(false);
      await this.paginated.refetch();
      return;
    }

    if (decision === 'submit' && customFields) {
      const tagId = mode === 'new' ? (this.shell.detail.lastPayload()?.['id'] as string) : value.id;
      try {
        await lastValueFrom(
          runInInjectionContext(this.injector, () =>
            mutateSubmitCustomFieldValuesTag({
              tagId,
              values: [...customFields.submissionValues()],
            }),
          ),
        );
      } catch {
        // Tag WAS saved — surface the partial failure clearly instead of
        // hiding it behind the generic success toast below.
        toast.error(`${this.transloco.translate('iam.tag.CustomFieldValuesSaveFailed')}`);
        this.dialogOpen.set(false);
        await this.paginated.refetch();
        return;
      }
    }
    // #endregion

    const verb = mode === 'new' ? 'Created.F' : 'Saved.F';
    toast.success(`${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`);
    this.dialogOpen.set(false);
    await this.paginated.refetch();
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
