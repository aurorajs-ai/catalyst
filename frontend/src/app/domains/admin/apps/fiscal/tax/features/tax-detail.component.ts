/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  getRelationsNode,
  getSearchableColumnIds,
  GridSelectMultipleElements,
  useAggregateShell,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  usePivotMembership,
  type DataTableColumnDef,
  type ServerTableState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePercent } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type CommonAdministrativeAreaLevel1,
  type CommonCountry,
  type FiscalPosition,
  type FiscalTax,
  type FiscalTaxGroup,
  type FiscalTaxPosition,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { getPositionStandaloneColumns, POSITION_LIST_CONFIG } from '../../position';
import {
  deleteMutation as taxPositionDeleteMutation,
  getQuery as taxPositionGetQuery,
  insertMutation as taxPositionInsertMutation,
} from '../../tax-position/data-access/tax-position.graphql';
import { TAX_DETAIL_CONFIG } from '../data-access/tax.detail-config';
import { TAX_LIST_CONFIG } from '../data-access/tax.list-config';
import { TaxFormComponent } from './tax-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    TaxFormComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucidePercent }), provideTranslocoScope('fiscal')],
  template: `
    <ng-container *transloco="let t; scope: 'fiscal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePercent"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('fiscal.tax.Tax') }}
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
            hlmBtn
            size="sm"
            form="tax-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('fiscal.tax.TaxDetails') }}</h3>
            <p hlmCardDescription>{{ t('fiscal.tax.TaxDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-tax-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [taxGroupOptions]="taxGroupOptions()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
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
              <h3 hlmCardTitle>{{ t('fiscal.tax.Positions') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="positionPivot.linked.data()"
                [linkedColumns]="positionLinkedColumns"
                [candidatesData]="positionPivot.candidates.data()"
                [candidatesColumns]="positionCandidatesColumns"
                [linkedIds]="positionPivot.membership.linkedIds()"
                [loading]="{
                  linked: positionPivot.linked.loading(),
                  candidates: positionPivot.candidates.loading(),
                }"
                [dialogTitle]="t('fiscal.tax.Positions')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="positionPivot.setLinkedState($event)"
                (candidatesStateChange)="positionPivot.setCandidatesState($event)"
                (linkRequested)="positionPivot.link($event)"
                (unlinkRequested)="positionPivot.unlink($event)"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class TaxDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<FiscalTax>({
    listConfig: TAX_LIST_CONFIG,
    detailConfig: TAX_DETAIL_CONFIG,
  });

  // Position manager (decomposed atoms — see template comment):
  //   - positionMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - positionLinkedTable shows target rows filtered by linkedIds.
  //   - positionCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - positionPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly positionLinkedColumns: DataTableColumnDef<FiscalPosition>[] =
    getPositionStandaloneColumns({ translator: this.transloco });
  protected readonly positionCandidatesColumns: DataTableColumnDef<FiscalPosition>[] =
    getPositionStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly positionRelations = getRelationsNode(this.positionLinkedColumns);
  private readonly positionSearchColumns = getSearchableColumnIds(this.positionLinkedColumns);
  private readonly positionList = useGraphqlList<FiscalPosition>(POSITION_LIST_CONFIG);
  private readonly positionMembership = usePivotMembership<FiscalTaxPosition>({
    pivotConfig: {
      getQuery: taxPositionGetQuery,
      getKey: 'objects',
      insertMutation: taxPositionInsertMutation,
      deleteMutation: taxPositionDeleteMutation,
    },
    parentField: 'taxId',
    childField: 'positionId',
    parentId: () => this.parentId(),
  });
  private readonly positionLinkedTable = usePaginatedDataTable<FiscalPosition>({
    paginate: (input) =>
      // Short-circuit when membership is empty: an `id IN (...)` over an empty
      // set is wasteful and fragile (the empty/sentinel array breaks against the
      // UUID column), so we return an empty page locally instead.
      this.positionMembership.linkedIds().size === 0
        ? of({ count: 0, total: 0, rows: [] })
        : this.positionList.paginate(input),
    columns: this.positionLinkedColumns,
    searchableColumnIds: this.positionSearchColumns,
    constraint: () => ({
      id: { in: Array.from(this.positionMembership.linkedIds()) },
    }),
    relations: () => this.positionRelations,
  });
  private readonly positionCandidatesTable = usePaginatedDataTable<FiscalPosition>({
    paginate: (input) => this.positionList.paginate(input),
    columns: this.positionCandidatesColumns,
    searchableColumnIds: this.positionSearchColumns,
    relations: () => this.positionRelations,
  });
  protected readonly positionPivot = {
    linked: this.positionLinkedTable,
    candidates: this.positionCandidatesTable,
    membership: this.positionMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.positionMembership.link(childIds);
      await this.positionLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.positionMembership.unlink(childIds);
      await this.positionLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.positionLinkedTable.sort.set(state.sorting);
      this.positionLinkedTable.pagination.set(state.pagination);
      this.positionLinkedTable.filters.set(state.columnFilters);
      this.positionLinkedTable.search.set(state.search);
      void this.positionLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.positionCandidatesTable.sort.set(state.sorting);
      this.positionCandidatesTable.pagination.set(state.pagination);
      this.positionCandidatesTable.filters.set(state.columnFilters);
      this.positionCandidatesTable.search.set(state.search);
      void this.positionCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.positionCandidatesTable.refetch();
      await this.positionMembership.refresh();
      await this.positionLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  readonly taxGroupOptions = signal<FiscalTaxGroup[]>([]);
  readonly countryOptions = signal<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Taxes', link: '/fiscal/tax' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: FiscalTax | null;
          taxGroupOptions?: FiscalTaxGroup[];
          countryOptions?: CommonCountry[];
          administrativeAreaLevel1Options?: CommonAdministrativeAreaLevel1[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.taxGroupOptions.set(data?.taxGroupOptions ?? []);
    this.countryOptions.set(data?.countryOptions ?? []);
    this.administrativeAreaLevel1Options.set(data?.administrativeAreaLevel1Options ?? []);
    void this.positionPivot.init();
  }

  async onSave(value: FiscalTax): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/fiscal/tax']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/fiscal/tax']);
  }
}
