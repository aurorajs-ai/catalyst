/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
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
import {
  lucideArchive,
  lucideLandmark,
  lucideMailCheck,
  lucideTriangleAlert,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalBusinessPartnerLegalEntity,
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { lastValueFrom, of } from 'rxjs';
import {
  BUSINESS_PARTNER_LIST_CONFIG,
  getBusinessPartnerStandaloneColumns,
} from '../../business-partner';
import {
  deleteMutation as businessPartnerLegalEntityDeleteMutation,
  getQuery as businessPartnerLegalEntityGetQuery,
  insertMutation as businessPartnerLegalEntityInsertMutation,
} from '../../business-partner-legal-entity/data-access';
import { LegalEntityExtractionFieldListComponent } from '../../legal-entity-extraction-field/features';
import {
  mutateTestArchiveConnectionLegalEntity,
  mutateTestMailboxConnectionLegalEntity,
  queryArchivingStatusLegalEntity,
} from '../data-access/legal-entity-actions.fetcher';
import { LEGAL_ENTITY_DETAIL_CONFIG } from '../data-access/legal-entity.detail-config';
import { LEGAL_ENTITY_LIST_CONFIG } from '../data-access/legal-entity.list-config';
import { LegalEntityFormComponent } from './legal-entity-form.component';

// Error codes of the archive connection test that have a translated reason.
const ARCHIVE_CONNECTION_ERROR_CODES: readonly string[] = [
  'ARCHIVING_DISABLED',
  'CONFIGURATION_INCOMPLETE',
  'INVALID_CREDENTIALS',
  'HOST_KEY_MISMATCH',
  'CONNECTION_FAILED',
  'UPLOAD_FAILED',
];

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    /* #region customizations */
    HlmAlertImports,
    /* #endregion customizations */
    LegalEntityFormComponent,
    LegalEntityExtractionFieldListComponent,
    GridSelectMultipleElements,
  ],
  providers: [
    provideIcons({
      lucideLandmark,
      /* #region customizations */
      lucideArchive,
      lucideMailCheck,
      lucideTriangleAlert,
      /* #endregion customizations */
    }),
    provideTranslocoScope('business-partner-portal'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLandmark"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('business-partner-portal.legal-entity.LegalEntity') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <!-- #region customizations -->
          <!-- The test reads the PERSISTED configuration (the backend decrypts the saved
               credentials), so unsaved changes would be ignored: save first. -->
          @if (mode() === 'edit') {
            <button
              type="button"
              [disabled]="form.signalForm().dirty() || testingMailboxConnection()"
              hlmBtn
              variant="outline"
              size="sm"
              (click)="onTestMailboxConnection()"
            >
              @if (testingMailboxConnection()) {
                <hlm-spinner class="text-sm" />
              } @else {
                <ng-icon
                  name="lucideMailCheck"
                  class="text-[1em]"
                />
              }
              {{ t('business-partner-portal.legal-entity.TestMailboxConnection') }}
            </button>
            <!-- Hidden when the installation binds the empty archive adapter. -->
            @if (archivingEnabled()) {
              <button
                type="button"
                [disabled]="form.signalForm().dirty() || testingArchiveConnection()"
                hlmBtn
                variant="outline"
                size="sm"
                (click)="onTestArchiveConnection()"
              >
                @if (testingArchiveConnection()) {
                  <hlm-spinner class="text-sm" />
                } @else {
                  <ng-icon
                    name="lucideArchive"
                    class="text-[1em]"
                  />
                }
                {{ t('business-partner-portal.legal-entity.TestArchiveConnection') }}
              </button>
            }
          }
          <!-- #endregion customizations -->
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
            form="legal-entity-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- #region customizations -->
        <!-- BR-BPP-LEGAL-ENTITY-003: visible flag when the company is missing
             what the automatic invoice ingestion flow needs. Edit mode only —
             a brand-new record is always incomplete and would just be noise. -->
        @if (showIncompleteConfigurationAlert()) {
          <div
            hlmAlert
            variant="destructive"
          >
            <ng-icon
              name="lucideTriangleAlert"
              class="text-[1em]"
            />
            <h5 hlmAlertTitle>
              {{ t('business-partner-portal.legal-entity.ConfigurationIncomplete') }}
            </h5>
            <p hlmAlertDescription>
              {{ t('business-partner-portal.legal-entity.ConfigurationIncompleteDescription') }}
            </p>
          </div>
        }
        <!-- #endregion customizations -->

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('business-partner-portal.legal-entity.LegalEntityDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('business-partner-portal.legal-entity.LegalEntityDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-legal-entity-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [countryOptions]="countryOptions()"
              [administrativeAreaLevel1Options]="administrativeAreaLevel1Options()"
              [administrativeAreaLevel2Options]="administrativeAreaLevel2Options()"
              [administrativeAreaLevel3Options]="administrativeAreaLevel3Options()"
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
              <h3 hlmCardTitle>{{ t('business-partner-portal.legal-entity.BusinessPartners') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="businessPartnerPivot.linked.data()"
                [linkedColumns]="businessPartnerLinkedColumns"
                [candidatesData]="businessPartnerPivot.candidates.data()"
                [candidatesColumns]="businessPartnerCandidatesColumns"
                [linkedIds]="businessPartnerPivot.membership.linkedIds()"
                [loading]="{
                  linked: businessPartnerPivot.linked.loading(),
                  candidates: businessPartnerPivot.candidates.loading(),
                }"
                [dialogTitle]="t('business-partner-portal.legal-entity.BusinessPartners')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="businessPartnerPivot.setLinkedState($event)"
                (candidatesStateChange)="businessPartnerPivot.setCandidatesState($event)"
                (linkRequested)="businessPartnerPivot.link($event)"
                (unlinkRequested)="businessPartnerPivot.unlink($event)"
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
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.legal-entity-extraction-field.Title') }}
              </h3>
            </div>
            <div hlmCardContent>
              <au-legal-entity-extraction-field-list
                [parentFilter]="{ field: 'legalEntityId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class LegalEntityDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  /* #region customizations */
  private readonly injector = inject(Injector);
  /* #endregion customizations */

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<BusinessPartnerPortalLegalEntity>({
    listConfig: LEGAL_ENTITY_LIST_CONFIG,
    detailConfig: LEGAL_ENTITY_DETAIL_CONFIG,
  });

  // BusinessPartner manager (decomposed atoms — see template comment):
  //   - businessPartnerMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - businessPartnerLinkedTable shows target rows filtered by linkedIds.
  //   - businessPartnerCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - businessPartnerPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly businessPartnerLinkedColumns: DataTableColumnDef<BusinessPartnerPortalBusinessPartner>[] =
    getBusinessPartnerStandaloneColumns({ translator: this.transloco });
  protected readonly businessPartnerCandidatesColumns: DataTableColumnDef<BusinessPartnerPortalBusinessPartner>[] =
    getBusinessPartnerStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly businessPartnerRelations = getRelationsNode(this.businessPartnerLinkedColumns);
  private readonly businessPartnerSearchColumns = getSearchableColumnIds(
    this.businessPartnerLinkedColumns,
  );
  private readonly businessPartnerList = useGraphqlList<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG,
  );
  private readonly businessPartnerMembership =
    usePivotMembership<BusinessPartnerPortalBusinessPartnerLegalEntity>({
      pivotConfig: {
        getQuery: businessPartnerLegalEntityGetQuery,
        getKey: 'objects',
        insertMutation: businessPartnerLegalEntityInsertMutation,
        deleteMutation: businessPartnerLegalEntityDeleteMutation,
      },
      parentField: 'legalEntityId',
      childField: 'businessPartnerId',
      parentId: () => this.parentId(),
    });
  private readonly businessPartnerLinkedTable =
    usePaginatedDataTable<BusinessPartnerPortalBusinessPartner>({
      paginate: (input) =>
        // Short-circuit when membership is empty: an `id IN (...)` over an empty
        // set is wasteful and fragile (the empty/sentinel array breaks against the
        // UUID column), so we return an empty page locally instead.
        this.businessPartnerMembership.linkedIds().size === 0
          ? of({ count: 0, total: 0, rows: [] })
          : this.businessPartnerList.paginate(input),
      columns: this.businessPartnerLinkedColumns,
      searchableColumnIds: this.businessPartnerSearchColumns,
      constraint: () => ({
        id: { in: Array.from(this.businessPartnerMembership.linkedIds()) },
      }),
      relations: () => this.businessPartnerRelations,
    });
  private readonly businessPartnerCandidatesTable =
    usePaginatedDataTable<BusinessPartnerPortalBusinessPartner>({
      paginate: (input) => this.businessPartnerList.paginate(input),
      columns: this.businessPartnerCandidatesColumns,
      searchableColumnIds: this.businessPartnerSearchColumns,
      relations: () => this.businessPartnerRelations,
    });
  protected readonly businessPartnerPivot = {
    linked: this.businessPartnerLinkedTable,
    candidates: this.businessPartnerCandidatesTable,
    membership: this.businessPartnerMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.businessPartnerMembership.link(childIds);
      await this.businessPartnerLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.businessPartnerMembership.unlink(childIds);
      await this.businessPartnerLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.businessPartnerLinkedTable.sort.set(state.sorting);
      this.businessPartnerLinkedTable.pagination.set(state.pagination);
      this.businessPartnerLinkedTable.filters.set(state.columnFilters);
      this.businessPartnerLinkedTable.search.set(state.search);
      void this.businessPartnerLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.businessPartnerCandidatesTable.sort.set(state.sorting);
      this.businessPartnerCandidatesTable.pagination.set(state.pagination);
      this.businessPartnerCandidatesTable.filters.set(state.columnFilters);
      this.businessPartnerCandidatesTable.search.set(state.search);
      void this.businessPartnerCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.businessPartnerCandidatesTable.refetch();
      await this.businessPartnerMembership.refresh();
      await this.businessPartnerLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  readonly countryOptions = signal<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = signal<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = signal<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = signal<CommonAdministrativeAreaLevel3[]>([]);

  /* #region customizations */
  // BR-BPP-LEGAL-ENTITY-003: readOnly excludes isConfigurationComplete from
  // the generated form entirely, so the indicator is hand-written here.
  readonly showIncompleteConfigurationAlert = computed(
    () => this.mode() === 'edit' && this.shell.initial()?.isConfigurationComplete === false,
  );
  protected readonly testingMailboxConnection = signal(false);
  protected readonly testingArchiveConnection = signal(false);
  protected readonly archivingEnabled = signal(false);
  /* #endregion customizations */

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.LegalEntities', link: '/business-partner-portal/legal-entity' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalLegalEntity | null;
          countryOptions?: CommonCountry[];
          administrativeAreaLevel1Options?: CommonAdministrativeAreaLevel1[];
          administrativeAreaLevel2Options?: CommonAdministrativeAreaLevel2[];
          administrativeAreaLevel3Options?: CommonAdministrativeAreaLevel3[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.countryOptions.set(data?.countryOptions ?? []);
    this.administrativeAreaLevel1Options.set(data?.administrativeAreaLevel1Options ?? []);
    this.administrativeAreaLevel2Options.set(data?.administrativeAreaLevel2Options ?? []);
    this.administrativeAreaLevel3Options.set(data?.administrativeAreaLevel3Options ?? []);
    void this.businessPartnerPivot.init();
    /* #region customizations */
    this.loadArchivingStatus();
    /* #endregion customizations */
  }

  async onSave(value: BusinessPartnerPortalLegalEntity): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/business-partner-portal/legal-entity']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/business-partner-portal/legal-entity']);
  }

  /* #region customizations */
  // Tests the saved mailbox configuration of this legal entity. The fetcher calls `inject(Apollo)`,
  // so it re-enters the component's injection context (the call runs from a click, not from the
  // constructor).
  protected async onTestMailboxConnection(): Promise<void> {
    const id = this.parentId();
    if (!id) return;

    this.testingMailboxConnection.set(true);
    try {
      const result = await lastValueFrom(
        runInInjectionContext(this.injector, () => mutateTestMailboxConnectionLegalEntity(id)),
      );

      if (result?.success) {
        toast.success(
          this.transloco.translate(
            'business-partner-portal.legal-entity.TestMailboxConnectionSuccess',
          ),
        );
        // BR-BPP-LEGAL-ENTITY-003: a successful test recomputes isConfigurationComplete in the
        // backend; reload the record so the "configuration incomplete" alert follows it. The
        // button is disabled while the form is dirty, so no unsaved edit is overwritten.
        await this.shell.fetchForEdit(id);
      } else if (result) {
        toast.error(
          this.transloco.translate(
            'business-partner-portal.legal-entity.TestMailboxConnectionFailed',
            {
              reason: this.transloco.translate(
                `business-partner-portal.legal-entity.MailboxConnectionError.${result.errorCode}`,
              ),
            },
          ),
        );
      }
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.testingMailboxConnection.set(false);
    }
  }

  // Reads once whether the installation archives invoices; a failed read hides the archive button.
  private loadArchivingStatus(): void {
    if (this.mode() !== 'edit') return;
    runInInjectionContext(this.injector, () => queryArchivingStatusLegalEntity()).subscribe({
      next: (status) => this.archivingEnabled.set(status?.isEnabled === true),
      error: () => this.archivingEnabled.set(false),
    });
  }

  // Tests the saved archive configuration. There is no completeness flag to refresh afterwards.
  protected async onTestArchiveConnection(): Promise<void> {
    const id = this.parentId();
    if (!id) return;

    this.testingArchiveConnection.set(true);
    try {
      const result = await lastValueFrom(
        runInInjectionContext(this.injector, () => mutateTestArchiveConnectionLegalEntity(id)),
      );

      if (result?.success) {
        toast.success(
          this.transloco.translate(
            'business-partner-portal.legal-entity.TestArchiveConnectionSuccess',
          ),
        );
      } else if (result) {
        const reasonKey = `business-partner-portal.legal-entity.ArchiveConnectionError.${result.errorCode}`;
        const known = ARCHIVE_CONNECTION_ERROR_CODES.includes(result.errorCode ?? '');
        toast.error(
          this.transloco.translate(
            'business-partner-portal.legal-entity.TestArchiveConnectionFailed',
            {
              reason: this.transloco.translate(
                known
                  ? reasonKey
                  : 'business-partner-portal.legal-entity.ArchiveConnectionError.UNKNOWN',
              ),
            },
          ),
        );
      }
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.testingArchiveConnection.set(false);
    }
  }
  /* #endregion customizations */
}
