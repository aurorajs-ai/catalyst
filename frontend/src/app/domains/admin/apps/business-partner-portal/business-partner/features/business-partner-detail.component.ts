/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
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
import { lucideBuilding2 } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalBusinessPartnerLegalEntity,
  type BusinessPartnerPortalLegalEntity,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import {
  deleteMutation as businessPartnerLegalEntityDeleteMutation,
  getQuery as businessPartnerLegalEntityGetQuery,
  insertMutation as businessPartnerLegalEntityInsertMutation,
} from '../../business-partner-legal-entity/data-access/business-partner-legal-entity.graphql';
import { getLegalEntityStandaloneColumns, LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { PartnerContactListComponent } from '../../partner-contact/features';
import { BUSINESS_PARTNER_DETAIL_CONFIG } from '../data-access/business-partner.detail-config';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../data-access/business-partner.list-config';
import { BusinessPartnerFormComponent } from './business-partner-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    BusinessPartnerFormComponent,
    PartnerContactListComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucideBuilding2 }), provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBuilding2"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.business-partner.BusinessPartner') }}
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
            form="business-partner-form"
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
            <h3 hlmCardTitle>
              {{ t('business-partner-portal.business-partner.BusinessPartnerDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.business-partner.BusinessPartnerDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-business-partner-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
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
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.business-partner.LegalEntities') }}
              </h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="legalEntityPivot.linked.data()"
                [linkedColumns]="legalEntityLinkedColumns"
                [candidatesData]="legalEntityPivot.candidates.data()"
                [candidatesColumns]="legalEntityCandidatesColumns"
                [linkedIds]="legalEntityPivot.membership.linkedIds()"
                [loading]="{
                  linked: legalEntityPivot.linked.loading(),
                  candidates: legalEntityPivot.candidates.loading(),
                }"
                [dialogTitle]="t('business-partner-portal.business-partner.LegalEntities')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="legalEntityPivot.setLinkedState($event)"
                (candidatesStateChange)="legalEntityPivot.setCandidatesState($event)"
                (linkRequested)="legalEntityPivot.link($event)"
                (unlinkRequested)="legalEntityPivot.unlink($event)"
              />
            </div>
          </section>
        }
        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('business-partner-portal.partner-contact.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <!-- #region AI customizations — thread parent tenantId to embed contacts (D5/D6) -->
              <au-partner-contact-list
                [parentFilter]="{ field: 'businessPartnerId', value: parentId() ?? '' }"
                [parentTenantId]="shell.initial()?.tenantId ?? ''"
                mode="embed"
                surface="card"
              />
              <!-- #endregion AI customizations -->
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class BusinessPartnerDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<BusinessPartnerPortalBusinessPartner>({
    listConfig: BUSINESS_PARTNER_LIST_CONFIG,
    detailConfig: BUSINESS_PARTNER_DETAIL_CONFIG,
  });

  // LegalEntity manager (decomposed atoms — see template comment):
  //   - legalEntityMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - legalEntityLinkedTable shows target rows filtered by linkedIds.
  //   - legalEntityCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - legalEntityPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly legalEntityLinkedColumns: DataTableColumnDef<BusinessPartnerPortalLegalEntity>[] =
    getLegalEntityStandaloneColumns({ translator: this.transloco });
  protected readonly legalEntityCandidatesColumns: DataTableColumnDef<BusinessPartnerPortalLegalEntity>[] =
    getLegalEntityStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly legalEntityRelations = getRelationsNode(this.legalEntityLinkedColumns);
  private readonly legalEntitySearchColumns = getSearchableColumnIds(this.legalEntityLinkedColumns);
  private readonly legalEntityList =
    useGraphqlList<BusinessPartnerPortalLegalEntity>(LEGAL_ENTITY_LIST_CONFIG);
  private readonly legalEntityMembership =
    usePivotMembership<BusinessPartnerPortalBusinessPartnerLegalEntity>({
      pivotConfig: {
        getQuery: businessPartnerLegalEntityGetQuery,
        getKey: 'objects',
        insertMutation: businessPartnerLegalEntityInsertMutation,
        deleteMutation: businessPartnerLegalEntityDeleteMutation,
      },
      parentField: 'businessPartnerId',
      childField: 'legalEntityId',
      parentId: () => this.parentId(),
    });
  private readonly legalEntityLinkedTable = usePaginatedDataTable<BusinessPartnerPortalLegalEntity>(
    {
      paginate: (input) =>
        // Short-circuit when membership is empty: an `id IN (...)` over an empty
        // set is wasteful and fragile (the empty/sentinel array breaks against the
        // UUID column), so we return an empty page locally instead.
        this.legalEntityMembership.linkedIds().size === 0
          ? of({ count: 0, total: 0, rows: [] })
          : this.legalEntityList.paginate(input),
      columns: this.legalEntityLinkedColumns,
      searchableColumnIds: this.legalEntitySearchColumns,
      constraint: () => ({
        id: { in: Array.from(this.legalEntityMembership.linkedIds()) },
      }),
      relations: () => this.legalEntityRelations,
    },
  );
  private readonly legalEntityCandidatesTable =
    usePaginatedDataTable<BusinessPartnerPortalLegalEntity>({
      paginate: (input) => this.legalEntityList.paginate(input),
      columns: this.legalEntityCandidatesColumns,
      searchableColumnIds: this.legalEntitySearchColumns,
      relations: () => this.legalEntityRelations,
    });
  protected readonly legalEntityPivot = {
    linked: this.legalEntityLinkedTable,
    candidates: this.legalEntityCandidatesTable,
    membership: this.legalEntityMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.legalEntityMembership.link(childIds);
      await this.legalEntityLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.legalEntityMembership.unlink(childIds);
      await this.legalEntityLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.legalEntityLinkedTable.sort.set(state.sorting);
      this.legalEntityLinkedTable.pagination.set(state.pagination);
      this.legalEntityLinkedTable.filters.set(state.columnFilters);
      this.legalEntityLinkedTable.search.set(state.search);
      void this.legalEntityLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.legalEntityCandidatesTable.sort.set(state.sorting);
      this.legalEntityCandidatesTable.pagination.set(state.pagination);
      this.legalEntityCandidatesTable.filters.set(state.columnFilters);
      this.legalEntityCandidatesTable.search.set(state.search);
      void this.legalEntityCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.legalEntityCandidatesTable.refetch();
      await this.legalEntityMembership.refresh();
      await this.legalEntityLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.BusinessPartners',
      link: '/business-partner-portal/business-partner',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as
      BusinessPartnerPortalBusinessPartner | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
    void this.legalEntityPivot.init();
  }

  async onSave(value: BusinessPartnerPortalBusinessPartner): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/business-partner']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/business-partner']);
  }
}
