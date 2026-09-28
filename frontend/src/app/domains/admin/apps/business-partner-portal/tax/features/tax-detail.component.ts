/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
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
  type BusinessPartnerPortalFiscalPosition,
  type BusinessPartnerPortalTax,
  type BusinessPartnerPortalTaxFiscalPosition,
  type BusinessPartnerPortalTaxGroup,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import {
  FISCAL_POSITION_LIST_CONFIG,
  getFiscalPositionStandaloneColumns,
} from '../../fiscal-position';
import {
  deleteMutation as taxFiscalPositionDeleteMutation,
  getQuery as taxFiscalPositionGetQuery,
  insertMutation as taxFiscalPositionInsertMutation,
} from '../../tax-fiscal-position/data-access/tax-fiscal-position.graphql';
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
  providers: [provideIcons({ lucidePercent }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePercent"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.tax.Tax') }}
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
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('business-partner-portal.tax.TaxDetails') }}</h3>
            <p hlmCardDescription>{{ t('business-partner-portal.tax.TaxDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-tax-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [taxGroupOptions]="taxGroupOptions()"
              [countryOptions]="countryOptions()"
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
              <h3 hlmCardTitle>{{ t('business-partner-portal.tax.FiscalPositions') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="fiscalPositionPivot.linked.data()"
                [linkedColumns]="fiscalPositionLinkedColumns"
                [candidatesData]="fiscalPositionPivot.candidates.data()"
                [candidatesColumns]="fiscalPositionCandidatesColumns"
                [linkedIds]="fiscalPositionPivot.membership.linkedIds()"
                [loading]="{
                  linked: fiscalPositionPivot.linked.loading(),
                  candidates: fiscalPositionPivot.candidates.loading(),
                }"
                [dialogTitle]="t('business-partner-portal.tax.FiscalPositions')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="fiscalPositionPivot.setLinkedState($event)"
                (candidatesStateChange)="fiscalPositionPivot.setCandidatesState($event)"
                (linkRequested)="fiscalPositionPivot.link($event)"
                (unlinkRequested)="fiscalPositionPivot.unlink($event)"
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

  readonly shell = useAggregateShell<BusinessPartnerPortalTax>({
    listConfig: TAX_LIST_CONFIG,
    detailConfig: TAX_DETAIL_CONFIG,
  });

  // FiscalPosition manager (decomposed atoms — see template comment):
  //   - fiscalPositionMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - fiscalPositionLinkedTable shows target rows filtered by linkedIds.
  //   - fiscalPositionCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - fiscalPositionPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly fiscalPositionLinkedColumns: DataTableColumnDef<BusinessPartnerPortalFiscalPosition>[] =
    getFiscalPositionStandaloneColumns({ translator: this.transloco });
  protected readonly fiscalPositionCandidatesColumns: DataTableColumnDef<BusinessPartnerPortalFiscalPosition>[] =
    getFiscalPositionStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly fiscalPositionRelations = getRelationsNode(this.fiscalPositionLinkedColumns);
  private readonly fiscalPositionSearchColumns = getSearchableColumnIds(
    this.fiscalPositionLinkedColumns,
  );
  private readonly fiscalPositionList = useGraphqlList<BusinessPartnerPortalFiscalPosition>(
    FISCAL_POSITION_LIST_CONFIG,
  );
  private readonly fiscalPositionMembership =
    usePivotMembership<BusinessPartnerPortalTaxFiscalPosition>({
      pivotConfig: {
        getQuery: taxFiscalPositionGetQuery,
        getKey: 'objects',
        insertMutation: taxFiscalPositionInsertMutation,
        deleteMutation: taxFiscalPositionDeleteMutation,
      },
      parentField: 'taxId',
      childField: 'fiscalPositionId',
      parentId: () => this.parentId(),
    });
  private readonly fiscalPositionLinkedTable =
    usePaginatedDataTable<BusinessPartnerPortalFiscalPosition>({
      paginate: (input) =>
        // Short-circuit when membership is empty: an `id IN (...)` over an empty
        // set is wasteful and fragile (the empty/sentinel array breaks against the
        // UUID column), so we return an empty page locally instead.
        this.fiscalPositionMembership.linkedIds().size === 0
          ? of({ count: 0, total: 0, rows: [] })
          : this.fiscalPositionList.paginate(input),
      columns: this.fiscalPositionLinkedColumns,
      searchableColumnIds: this.fiscalPositionSearchColumns,
      constraint: () => ({
        id: { in: Array.from(this.fiscalPositionMembership.linkedIds()) },
      }),
      relations: () => this.fiscalPositionRelations,
    });
  private readonly fiscalPositionCandidatesTable =
    usePaginatedDataTable<BusinessPartnerPortalFiscalPosition>({
      paginate: (input) => this.fiscalPositionList.paginate(input),
      columns: this.fiscalPositionCandidatesColumns,
      searchableColumnIds: this.fiscalPositionSearchColumns,
      relations: () => this.fiscalPositionRelations,
    });
  protected readonly fiscalPositionPivot = {
    linked: this.fiscalPositionLinkedTable,
    candidates: this.fiscalPositionCandidatesTable,
    membership: this.fiscalPositionMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.fiscalPositionMembership.link(childIds);
      await this.fiscalPositionLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.fiscalPositionMembership.unlink(childIds);
      await this.fiscalPositionLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.fiscalPositionLinkedTable.sort.set(state.sorting);
      this.fiscalPositionLinkedTable.pagination.set(state.pagination);
      this.fiscalPositionLinkedTable.filters.set(state.columnFilters);
      this.fiscalPositionLinkedTable.search.set(state.search);
      void this.fiscalPositionLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.fiscalPositionCandidatesTable.sort.set(state.sorting);
      this.fiscalPositionCandidatesTable.pagination.set(state.pagination);
      this.fiscalPositionCandidatesTable.filters.set(state.columnFilters);
      this.fiscalPositionCandidatesTable.search.set(state.search);
      void this.fiscalPositionCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.fiscalPositionCandidatesTable.refetch();
      await this.fiscalPositionMembership.refresh();
      await this.fiscalPositionLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  readonly taxGroupOptions = signal<BusinessPartnerPortalTaxGroup[]>([]);
  readonly countryOptions = signal<CommonCountry[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Taxes', link: '/business-partner-portal/tax' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalTax | null;
          taxGroupOptions?: BusinessPartnerPortalTaxGroup[];
          countryOptions?: CommonCountry[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.taxGroupOptions.set(data?.taxGroupOptions ?? []);
    this.countryOptions.set(data?.countryOptions ?? []);
    void this.fiscalPositionPivot.init();
  }

  async onSave(value: BusinessPartnerPortalTax): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/tax']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/tax']);
  }
}
