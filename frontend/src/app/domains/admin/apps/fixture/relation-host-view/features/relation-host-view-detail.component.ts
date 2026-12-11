/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  getRelationsNode,
  getSearchableColumnIds,
  GridSelectMultipleElements,
  useAggregateShell,
  useAsyncSearchList,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  usePivotMembership,
  type DataTableColumnDef,
  type ServerTableState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLink } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type FixtureLargeCatalogItem,
  type FixtureRelationHostView,
  type FixtureRelationHostViewGridMultipleItem,
  type FixtureSmallCatalogItem,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import {
  getLargeCatalogItemStandaloneColumns,
  LARGE_CATALOG_ITEM_LIST_CONFIG,
} from '../../large-catalog-item';
import {
  deleteMutation as relationHostViewGridMultipleItemDeleteMutation,
  getQuery as relationHostViewGridMultipleItemGetQuery,
  insertMutation as relationHostViewGridMultipleItemInsertMutation,
} from '../../relation-host-view-grid-multiple-item/data-access';
import { RELATION_HOST_VIEW_DETAIL_CONFIG } from '../data-access/relation-host-view.detail-config';
import { RELATION_HOST_VIEW_LIST_CONFIG } from '../data-access/relation-host-view.list-config';
import { RelationHostViewFormComponent } from './relation-host-view-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    RelationHostViewFormComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucideLink }), provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="fixture.relation-host-view.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLink"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('fixture.relation-host-view.RelationHostView') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            data-tour="fixture.relation-host-view.save"
            hlmBtn
            size="sm"
            form="relation-host-view-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('fixture.relation-host-view.RelationHostViewDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('fixture.relation-host-view.RelationHostViewDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-relation-host-view-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [selectItemOptions]="selectItemOptions()"
              [searchItemOptions]="searchItemOptions()"
              [asyncItemOptions]="asyncItem.options()"
              [asyncItemLoading]="asyncItem.loading()"
              [gridItemData]="gridItemPicker.table.data()"
              [gridItemLoading]="gridItemPicker.table.loading()"
              [gridItemColumns]="gridItemColumns"
              [multipleSelectItemOptions]="multipleSelectItemOptions()"
              [multipleSearchItemOptions]="multipleSearchItemOptions()"
              [asyncMultipleItemOptions]="asyncMultipleItem.options()"
              [asyncMultipleItemLoading]="asyncMultipleItem.loading()"
              (asyncItemSearch)="asyncItem.onSearch($event)"
              (asyncItemLoadMore)="asyncItem.onLoadMore()"
              (gridItemStateChange)="gridItemPicker.setState($event)"
              (asyncMultipleItemSearch)="asyncMultipleItem.onSearch($event)"
              (asyncMultipleItemLoadMore)="asyncMultipleItem.onLoadMore()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('fixture.relation-host-view.GridMultipleItems') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="gridMultipleItemPivot.linked.data()"
                [linkedColumns]="gridMultipleItemLinkedColumns"
                [candidatesData]="gridMultipleItemPivot.candidates.data()"
                [candidatesColumns]="gridMultipleItemCandidatesColumns"
                [linkedIds]="gridMultipleItemPivot.membership.linkedIds()"
                [loading]="{
                  linked: gridMultipleItemPivot.linked.loading(),
                  candidates: gridMultipleItemPivot.candidates.loading(),
                }"
                [dialogTitle]="t('fixture.relation-host-view.GridMultipleItems')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="gridMultipleItemPivot.setLinkedState($event)"
                (candidatesStateChange)="gridMultipleItemPivot.setCandidatesState($event)"
                (linkRequested)="gridMultipleItemPivot.link($event)"
                (unlinkRequested)="gridMultipleItemPivot.unlink($event)"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class RelationHostViewDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<FixtureRelationHostView>({
    listConfig: RELATION_HOST_VIEW_LIST_CONFIG,
    detailConfig: RELATION_HOST_VIEW_DETAIL_CONFIG,
  });

  // GridMultipleItem manager (decomposed atoms — see template comment):
  //   - gridMultipleItemMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - gridMultipleItemLinkedTable shows target rows filtered by linkedIds.
  //   - gridMultipleItemCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - gridMultipleItemPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly gridMultipleItemLinkedColumns: DataTableColumnDef<FixtureLargeCatalogItem>[] =
    getLargeCatalogItemStandaloneColumns({ translator: this.transloco });
  protected readonly gridMultipleItemCandidatesColumns: DataTableColumnDef<FixtureLargeCatalogItem>[] =
    getLargeCatalogItemStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly gridMultipleItemRelations = getRelationsNode(this.gridMultipleItemLinkedColumns);
  private readonly gridMultipleItemSearchColumns = getSearchableColumnIds(
    this.gridMultipleItemLinkedColumns,
  );
  private readonly gridMultipleItemList = useGraphqlList<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG,
  );
  private readonly gridMultipleItemMembership =
    usePivotMembership<FixtureRelationHostViewGridMultipleItem>({
      pivotConfig: {
        getQuery: relationHostViewGridMultipleItemGetQuery,
        getKey: 'objects',
        insertMutation: relationHostViewGridMultipleItemInsertMutation,
        deleteMutation: relationHostViewGridMultipleItemDeleteMutation,
      },
      parentField: 'relationHostViewId',
      childField: 'gridMultipleItemId',
      parentId: () => this.parentId(),
    });
  private readonly gridMultipleItemLinkedTable = usePaginatedDataTable<FixtureLargeCatalogItem>({
    paginate: (input) =>
      // Short-circuit when membership is empty: an `id IN (...)` over an empty
      // set is wasteful and fragile (the empty/sentinel array breaks against the
      // UUID column), so we return an empty page locally instead.
      this.gridMultipleItemMembership.linkedIds().size === 0
        ? of({ count: 0, total: 0, rows: [] })
        : this.gridMultipleItemList.paginate(input),
    columns: this.gridMultipleItemLinkedColumns,
    searchableColumnIds: this.gridMultipleItemSearchColumns,
    constraint: () => ({
      id: { in: Array.from(this.gridMultipleItemMembership.linkedIds()) },
    }),
    relations: () => this.gridMultipleItemRelations,
  });
  private readonly gridMultipleItemCandidatesTable = usePaginatedDataTable<FixtureLargeCatalogItem>(
    {
      paginate: (input) => this.gridMultipleItemList.paginate(input),
      columns: this.gridMultipleItemCandidatesColumns,
      searchableColumnIds: this.gridMultipleItemSearchColumns,
      relations: () => this.gridMultipleItemRelations,
    },
  );
  protected readonly gridMultipleItemPivot = {
    linked: this.gridMultipleItemLinkedTable,
    candidates: this.gridMultipleItemCandidatesTable,
    membership: this.gridMultipleItemMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.gridMultipleItemMembership.link(childIds);
      await this.gridMultipleItemLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.gridMultipleItemMembership.unlink(childIds);
      await this.gridMultipleItemLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.gridMultipleItemLinkedTable.sort.set(state.sorting);
      this.gridMultipleItemLinkedTable.pagination.set(state.pagination);
      this.gridMultipleItemLinkedTable.filters.set(state.filter);
      this.gridMultipleItemLinkedTable.search.set(state.search);
      void this.gridMultipleItemLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.gridMultipleItemCandidatesTable.sort.set(state.sorting);
      this.gridMultipleItemCandidatesTable.pagination.set(state.pagination);
      this.gridMultipleItemCandidatesTable.filters.set(state.filter);
      this.gridMultipleItemCandidatesTable.search.set(state.search);
      void this.gridMultipleItemCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.gridMultipleItemCandidatesTable.refetch();
      await this.gridMultipleItemMembership.refresh();
      await this.gridMultipleItemLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  readonly selectItemOptions = signal<FixtureSmallCatalogItem[]>([]);
  readonly searchItemOptions = signal<FixtureLargeCatalogItem[]>([]);
  protected readonly asyncItem = useAsyncSearchList<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    /* The resolver seeds only the first page of options: prepend the linked record so the select can show it. */
    initial: (() => {
      const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
        | {
            item?: FixtureRelationHostView | null;
            asyncItemOptions?: FixtureLargeCatalogItem[];
          }
        | null
        | undefined;
      const options = data?.asyncItemOptions ?? [];
      const linked = data?.item?.asyncItem;
      return linked && !options.some((option) => option.id === linked.id)
        ? [linked, ...options]
        : options;
    })(),
  });
  readonly gridItemColumns: DataTableColumnDef<FixtureLargeCatalogItem>[] =
    getLargeCatalogItemStandaloneColumns({ translator: this.transloco });
  private readonly gridItemList = useGraphqlList<FixtureLargeCatalogItem>(
    LARGE_CATALOG_ITEM_LIST_CONFIG,
  );
  private readonly gridItemTable = usePaginatedDataTable<FixtureLargeCatalogItem>({
    paginate: (input) => this.gridItemList.paginate(input),
    columns: this.gridItemColumns,
    searchableColumnIds: getSearchableColumnIds(this.gridItemColumns),
    relations: () => getRelationsNode(this.gridItemColumns),
  });
  protected readonly gridItemPicker = {
    table: this.gridItemTable,
    /* Sets the atoms directly: the dialog already sends the page it wants, and set() fires no
       TanStack callback, so the single refetch below is the only request. */
    setState: (state: ServerTableState): void => {
      this.gridItemTable.sort.set(state.sorting);
      this.gridItemTable.pagination.set(state.pagination);
      this.gridItemTable.search.set(state.search);
      void this.gridItemTable.refetch();
    },
  };
  readonly multipleSelectItemOptions = signal<FixtureSmallCatalogItem[]>([]);
  readonly multipleSearchItemOptions = signal<FixtureLargeCatalogItem[]>([]);
  protected readonly asyncMultipleItem = useAsyncSearchList<FixtureLargeCatalogItem>({
    listConfig: LARGE_CATALOG_ITEM_LIST_CONFIG,
    searchColumns: getSearchableColumnIds(
      getLargeCatalogItemStandaloneColumns({ translator: this.transloco }),
    ),
    initial:
      (
        (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
          { asyncMultipleItemOptions?: FixtureLargeCatalogItem[] } | null | undefined
      )?.asyncMultipleItemOptions ?? [],
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.RelationHostViews', link: '/fixture/relation-host-view' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: FixtureRelationHostView | null;
          selectItemOptions?: FixtureSmallCatalogItem[];
          searchItemOptions?: FixtureLargeCatalogItem[];
          asyncItemOptions?: FixtureLargeCatalogItem[];
          multipleSelectItemOptions?: FixtureSmallCatalogItem[];
          multipleSearchItemOptions?: FixtureLargeCatalogItem[];
          asyncMultipleItemOptions?: FixtureLargeCatalogItem[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.selectItemOptions.set(data?.selectItemOptions ?? []);
    this.searchItemOptions.set(data?.searchItemOptions ?? []);
    this.multipleSelectItemOptions.set(data?.multipleSelectItemOptions ?? []);
    this.multipleSearchItemOptions.set(data?.multipleSearchItemOptions ?? []);
    void this.gridMultipleItemPivot.init();
  }

  async onSave(value: FixtureRelationHostView): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/fixture/relation-host-view']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/fixture/relation-host-view']);
  }
}
