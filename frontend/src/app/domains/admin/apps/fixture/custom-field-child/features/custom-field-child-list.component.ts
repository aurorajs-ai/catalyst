/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  runInInjectionContext,
  signal,
  viewChild,
  type OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  CUSTOM_FIELD_COLUMN_PREFIX,
  CustomFieldCatalogService,
  DataTable,
  DataTableViews,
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
  useRelationFilterSource,
  useUrlWorkingState,
  type CustomFieldFilterMeta,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePackage, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type FixtureCustomFieldChild,
  type FixtureCustomFieldParent,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { getCustomFieldParentStandaloneColumns } from '../../custom-field-parent/custom-field-parent.columns';
import { CUSTOM_FIELD_PARENT_LIST_CONFIG } from '../../custom-field-parent/data-access';
import {
  getCustomFieldChildEmbedColumns,
  getCustomFieldChildStandaloneColumns,
} from '../custom-field-child.columns';
import { CUSTOM_FIELD_CHILD_DETAIL_CONFIG } from '../data-access/custom-field-child.detail-config';
import { CUSTOM_FIELD_CHILD_LIST_CONFIG } from '../data-access/custom-field-child.list-config';
import { CustomFieldChildFormEmbedComponent } from './custom-field-child-form-embed.component';
import { CustomFieldChildFormComponent } from './custom-field-child-form.component';
import { CustomFieldChildListActionsCell } from './custom-field-child-list-actions-cell.component';

@Component({
  selector: 'au-custom-field-child-list',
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
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    CustomFieldChildFormComponent,
    CustomFieldChildFormEmbedComponent,
  ],
  providers: [provideIcons({ lucidePlus, lucidePackage }), provideTranslocoScope('fixture')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'fixture'"
      [class]="containerClass()"
    >
      @if (mode() === 'standalone') {
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="fixture.custom-field-child.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePackage"
              class="text-[1em]"
            />
            {{ t('fixture.custom-field-child.Title') }}
          </h1>
        </div>
      }

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          @if (mode() === 'standalone') {
            <au-data-table-views
              [tableId]="tableId()"
              [workingState]="urlState"
              [columnToggle]="columnToggle"
              [columns]="filterableColumns()"
              [relationSources]="relationFilterSources"
            />
          }
        </div>
        <div class="flex items-center gap-2">
          <button
            hlmBtn
            size="sm"
            data-tour="fixture.custom-field-child.main-action"
            (click)="onNew()"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('fixture.custom-field-child.CustomFieldChild') }}
            </span>
          </button>
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="fixture.custom-field-child.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            #columnToggle
            [tableId]="tableId()"
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="custom-field-children"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('fixture.custom-field-child.NoCustomFieldChildrenFound')"
        [surface]="surface()"
        data-tour="fixture.custom-field-child.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Create / edit dialog -->
      <hlm-dialog
        [state]="dialogOpen() ? 'open' : 'closed'"
        (closed)="dialogOpen.set(false)"
        closeOnOutsidePointerEvents="false"
        autoFocus="form :is(input:not([type=hidden]), textarea, select, button:not([role=tab])):enabled:not([tabindex='-1']), hlm-dialog-footer button:enabled"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[90vh] w-[min(92vw,42rem)] overflow-y-auto sm:max-w-none"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ dialogMode() === 'new' ? t('Create') : t('Edit') }}
              {{ t('fixture.custom-field-child.CustomFieldChild') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('fixture.custom-field-child.CustomFieldChildDetailsDescription') }}
            </p>
          </hlm-dialog-header>
          @if (mode() === 'embed') {
            <au-custom-field-child-form-embed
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
                data-tour="fixture.custom-field-child.save"
                form="custom-field-child-form-embed"
                hlmBtn
              >
                @if (shell.loading()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ dialogMode() === 'new' ? t('Create') : t('Save') }}
              </button>
            </hlm-dialog-footer>
          } @else {
            <au-custom-field-child-form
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
                type="submit"
                [disabled]="
                  form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                "
                data-tour="fixture.custom-field-child.save"
                form="custom-field-child-form"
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
              {{ t('Delete') }} {{ t('fixture.custom-field-child.CustomFieldChild') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{ t('DeleteConfirmation', { name: customFieldChildToDelete()?.code }) }}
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
export default class CustomFieldChildListComponent implements OnInit {
  // inputs
  readonly mode = input<'standalone' | 'embed'>('standalone');
  readonly parentFilter = input<{ field: string; value: string } | null>(null);
  readonly surface = input<'background' | 'card' | 'popover' | 'muted'>('background');

  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // layout
  protected readonly containerClass = computed(() => listContainerClass(this.mode()));

  // state
  // Embed and standalone render different columns, so each keeps its own stored layout.
  protected readonly tableId = computed(() =>
    this.mode() === 'embed' ? 'fixture.customFieldChild.embed' : 'fixture.customFieldChild.list',
  );
  private readonly dataResolved =
    this.mode() === 'embed'
      ? null
      : (this.route.snapshot.data['pagination'] as
          | {
              pagination: DataTableData<FixtureCustomFieldChild> | undefined;
              workingState: ResolvedWorkingState;
            }
          | undefined);
  readonly customFieldChildToDelete = signal<FixtureCustomFieldChild | null>(null);
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<FixtureCustomFieldChild | null>(null);

  // columns
  // Mode is read at construction time — Aurora does not switch modes dynamically.
  private readonly baseColumns =
    this.mode() === 'embed'
      ? getCustomFieldChildEmbedColumns({ translator: this.transloco })
      : getCustomFieldChildStandaloneColumns({ translator: this.transloco });

  // custom fields (complete-custom-fields-capability, group 2, task 2.4):
  // catalog fetched once, entity-scoped — every group it returns is already
  // associated with this entity type (the port itself does the scoping), so
  // associatedGroupIds is simply every group id the catalog returned.
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  // No initialValue: undefined means "not loaded yet", which a deferred URL filter waits for.
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('FixtureCustomFieldChild'),
  );
  // ENCRYPTED is excluded HERE, once — the list never gives it a synthetic column, a search
  // target, or a filter entry, because none of those consumers ever see it in the first place
  // (mergeCustomFieldColumns keeps its own independent exclusion too: it is the @aurora library's
  // own contract for any host, not only this list).
  private readonly customFieldDefinitions = computed(() =>
    (this.customFieldCatalog()?.groups ?? []).flatMap((group) =>
      group.definitions.flatMap((definition) => {
        if (definition.type === 'encrypted') return [];
        return [
          {
            definitionId: definition.definitionId,
            groupId: group.groupId,
            key: definition.key,
            type: definition.type,
            label: definition.label,
            searchable: definition.searchable,
            filterable: definition.filterable,
            resolveOptionIds:
              definition.type === 'select' || definition.type === 'multiselect'
                ? (term: string) =>
                    (definition.options ?? [])
                      .filter((option) => option.label.toLowerCase().includes(term.toLowerCase()))
                      .map((option) => option.id)
                : undefined,
            resolveOptionLabel:
              definition.type === 'select' || definition.type === 'multiselect'
                ? (optionId: string) =>
                    (definition.options ?? []).find((option) => option.id === optionId)?.label ??
                    optionId
                : undefined,
          },
        ];
      }),
    ),
  );
  private readonly customFieldAssociatedGroupIds = computed(() =>
    (this.customFieldCatalog()?.groups ?? []).map((group) => group.groupId),
  );
  // baseColumns + one synthetic column per associated definition (never sortable — mergeCustomFieldColumns' own contract).
  private readonly customFieldColumns = computed(() =>
    mergeCustomFieldColumns(
      this.baseColumns,
      this.customFieldDefinitions(),
      this.customFieldAssociatedGroupIds(),
    ),
  );
  private readonly customFieldFilterMeta = computed(
    () =>
      new Map<string, CustomFieldFilterMeta>(
        this.customFieldDefinitions().map((definition) => [
          definition.definitionId,
          { type: definition.type, resolveOptionIds: definition.resolveOptionIds },
        ]),
      ),
  );
  private readonly customFieldSearchColumns = computed(() =>
    this.customFieldDefinitions()
      .filter(
        (definition) =>
          definition.searchable &&
          (definition.type === 'text' ||
            definition.type === 'select' ||
            definition.type === 'multiselect'),
      )
      .map((definition) =>
        definition.type === 'text'
          ? {
              kind: 'customField' as const,
              definitionId: definition.definitionId,
              type: 'text' as const,
            }
          : {
              kind: 'customField' as const,
              definitionId: definition.definitionId,
              type: definition.type as 'select' | 'multiselect',
              resolveOptionIds: definition.resolveOptionIds!,
            },
      ),
  );
  protected readonly filterableColumns = () => getFilterableColumns(this.customFieldColumns());
  protected readonly exportableColumns = () => getExportableColumns(this.customFieldColumns());
  protected readonly toggleableColumns = () => getToggleableColumns(this.customFieldColumns());
  private readonly searchColumns = () => [
    ...getSearchableColumnIds(this.baseColumns),
    ...this.customFieldSearchColumns(),
  ];
  private readonly relations = getRelationsNode(this.baseColumns);
  protected readonly columns = (): DataTableColumnDef<FixtureCustomFieldChild>[] => [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(CustomFieldChildListActionsCell, {
          inputs: {
            onRequestEdit: (customFieldChild: FixtureCustomFieldChild) =>
              this.onEdit(customFieldChild),
            onRequestDelete: (customFieldChild: FixtureCustomFieldChild) =>
              this.onDelete(customFieldChild),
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
    ...this.customFieldColumns(),
  ];

  // relation filter sources
  protected readonly parentFilterSource = useRelationFilterSource<FixtureCustomFieldParent>({
    listConfig: CUSTOM_FIELD_PARENT_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getCustomFieldParentStandaloneColumns({ translator: this.transloco }),
    ),
    displayFieldTemplate: '{name}',
  });
  protected readonly relationFilterSources = {
    'parent.name': this.parentFilterSource,
  };

  // composables
  readonly shell = useAggregateShell<FixtureCustomFieldChild>({
    listConfig: CUSTOM_FIELD_CHILD_LIST_CONFIG,
    detailConfig: CUSTOM_FIELD_CHILD_DETAIL_CONFIG,
  });
  protected readonly paginated = usePaginatedDataTable<FixtureCustomFieldChild>({
    paginate: (input) => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    resolveFilter: (filter) => resolveCustomFieldFilter(filter, this.customFieldFilterMeta()),
    constraint: () => {
      const pf = this.parentFilter();
      // Bare scalar equality is not valid DSL: the whitelist validator requires
      // the `{ eq: ... }` leaf.
      return pf ? { [pf.field]: { eq: pf.value } } : null;
    },
    relations: () => ({ ...this.relations, customFieldValues: true }),
  });

  // The route owns the URL only in standalone mode: signal inputs are not set yet in a field
  // initializer, so the gate is evaluated inside the binding effects.
  protected readonly urlState = useUrlWorkingState({
    tableId: 'fixture.customFieldChild.list',
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
    deferredMetadata: () =>
      this.customFieldCatalog() === undefined
        ? undefined
        : buildWorkingStateMetadata(this.customFieldColumns(), {
            defaultPageSize: DEFAULT_PAGE_SIZE,
          }),
    relationSources: this.relationFilterSources,
    resolved: this.dataResolved?.workingState,
    enabled: () => this.mode() === 'standalone',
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
    } else {
      /* Embed lists must not touch the page breadcrumb; mode is bound only after construction. */
      runInInjectionContext(this.injector, () =>
        useBreadcrumbs([{ translation: 'navigation.CustomFieldChildren' }]),
      );
    }
  }

  onNew() {
    this.dialogMode.set('new');
    this.dialogInitial.set(null);
    this.dialogOpen.set(true);
  }

  async onEdit(customFieldChild: FixtureCustomFieldChild) {
    const obj = await this.shell.fetchForEdit(customFieldChild.id, {
      constraint: { relations: { customFieldValues: true } },
    });
    this.dialogInitial.set(obj);
    this.dialogMode.set('edit');
    this.dialogOpen.set(true);
  }

  async onDialogSave(value: FixtureCustomFieldChild) {
    try {
      await this.shell.save(value, this.dialogMode());
      const verb = this.dialogMode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.dialogOpen.set(false);
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onDelete(customFieldChild: FixtureCustomFieldChild) {
    this.customFieldChildToDelete.set(customFieldChild);
    this.deleteDialog()?.open();
  }

  async onConfirmDelete() {
    const customFieldChild = this.customFieldChildToDelete();
    if (!customFieldChild) return;

    try {
      await lastValueFrom(this.shell.list.deleteById!(customFieldChild.id));
      toast.success(
        `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.customFieldChildToDelete.set(null);
    }
  }
}
