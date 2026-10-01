/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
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
import { lucideContact } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type AutomationRulesEngineDestinationCode,
  type AutomationRulesEngineDestinationCodeMailbox,
  type AutomationRulesEngineMailbox,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import {
  deleteMutation as rulesEngineDestinationCodeMailboxDeleteMutation,
  getQuery as rulesEngineDestinationCodeMailboxGetQuery,
  insertMutation as rulesEngineDestinationCodeMailboxInsertMutation,
} from '../../rules-engine-destination-code-mailbox/data-access/rules-engine-destination-code-mailbox.graphql';
import {
  getRulesEngineMailboxStandaloneColumns,
  RULES_ENGINE_MAILBOX_LIST_CONFIG,
} from '../../rules-engine-mailbox';
import { RULES_ENGINE_DESTINATION_CODE_DETAIL_CONFIG } from '../data-access/rules-engine-destination-code.detail-config';
import { RULES_ENGINE_DESTINATION_CODE_LIST_CONFIG } from '../data-access/rules-engine-destination-code.list-config';
import { RulesEngineDestinationCodeFormComponent } from './rules-engine-destination-code-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    RulesEngineDestinationCodeFormComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucideContact }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideContact"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('automation.rules-engine-destination-code.RulesEngineDestinationCode') }}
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
            form="rules-engine-destination-code-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('automation.rules-engine-destination-code.RulesEngineDestinationCodeDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'automation.rules-engine-destination-code.RulesEngineDestinationCodeDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-rules-engine-destination-code-form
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
              <h3 hlmCardTitle>{{ t('automation.rules-engine-destination-code.Mailboxes') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="mailboxPivot.linked.data()"
                [linkedColumns]="mailboxLinkedColumns"
                [candidatesData]="mailboxPivot.candidates.data()"
                [candidatesColumns]="mailboxCandidatesColumns"
                [linkedIds]="mailboxPivot.membership.linkedIds()"
                [loading]="{
                  linked: mailboxPivot.linked.loading(),
                  candidates: mailboxPivot.candidates.loading(),
                }"
                [dialogTitle]="t('automation.rules-engine-destination-code.Mailboxes')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="mailboxPivot.setLinkedState($event)"
                (candidatesStateChange)="mailboxPivot.setCandidatesState($event)"
                (linkRequested)="mailboxPivot.link($event)"
                (unlinkRequested)="mailboxPivot.unlink($event)"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class RulesEngineDestinationCodeDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<AutomationRulesEngineDestinationCode>({
    listConfig: RULES_ENGINE_DESTINATION_CODE_LIST_CONFIG,
    detailConfig: RULES_ENGINE_DESTINATION_CODE_DETAIL_CONFIG,
  });

  // Mailbox manager (decomposed atoms — see template comment):
  //   - mailboxMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - mailboxLinkedTable shows target rows filtered by linkedIds.
  //   - mailboxCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - mailboxPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly mailboxLinkedColumns: DataTableColumnDef<AutomationRulesEngineMailbox>[] =
    getRulesEngineMailboxStandaloneColumns({ translator: this.transloco });
  protected readonly mailboxCandidatesColumns: DataTableColumnDef<AutomationRulesEngineMailbox>[] =
    getRulesEngineMailboxStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly mailboxRelations = getRelationsNode(this.mailboxLinkedColumns);
  private readonly mailboxSearchColumns = getSearchableColumnIds(this.mailboxLinkedColumns);
  private readonly mailboxList = useGraphqlList<AutomationRulesEngineMailbox>(
    RULES_ENGINE_MAILBOX_LIST_CONFIG,
  );
  private readonly mailboxMembership =
    usePivotMembership<AutomationRulesEngineDestinationCodeMailbox>({
      pivotConfig: {
        getQuery: rulesEngineDestinationCodeMailboxGetQuery,
        getKey: 'objects',
        insertMutation: rulesEngineDestinationCodeMailboxInsertMutation,
        deleteMutation: rulesEngineDestinationCodeMailboxDeleteMutation,
      },
      parentField: 'rulesEngineDestinationCodeId',
      childField: 'mailboxId',
      parentId: () => this.parentId(),
    });
  private readonly mailboxLinkedTable = usePaginatedDataTable<AutomationRulesEngineMailbox>({
    paginate: (input) =>
      // Short-circuit when membership is empty: an `id IN (...)` over an empty
      // set is wasteful and fragile (the empty/sentinel array breaks against the
      // UUID column), so we return an empty page locally instead.
      this.mailboxMembership.linkedIds().size === 0
        ? of({ count: 0, total: 0, rows: [] })
        : this.mailboxList.paginate(input),
    columns: this.mailboxLinkedColumns,
    searchableColumnIds: this.mailboxSearchColumns,
    constraint: () => ({
      id: { in: Array.from(this.mailboxMembership.linkedIds()) },
    }),
    relations: () => this.mailboxRelations,
  });
  private readonly mailboxCandidatesTable = usePaginatedDataTable<AutomationRulesEngineMailbox>({
    paginate: (input) => this.mailboxList.paginate(input),
    columns: this.mailboxCandidatesColumns,
    searchableColumnIds: this.mailboxSearchColumns,
    relations: () => this.mailboxRelations,
  });
  protected readonly mailboxPivot = {
    linked: this.mailboxLinkedTable,
    candidates: this.mailboxCandidatesTable,
    membership: this.mailboxMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.mailboxMembership.link(childIds);
      await this.mailboxLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.mailboxMembership.unlink(childIds);
      await this.mailboxLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.mailboxLinkedTable.sort.set(state.sorting);
      this.mailboxLinkedTable.pagination.set(state.pagination);
      this.mailboxLinkedTable.filters.set(state.columnFilters);
      this.mailboxLinkedTable.search.set(state.search);
      void this.mailboxLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.mailboxCandidatesTable.sort.set(state.sorting);
      this.mailboxCandidatesTable.pagination.set(state.pagination);
      this.mailboxCandidatesTable.filters.set(state.columnFilters);
      this.mailboxCandidatesTable.search.set(state.search);
      void this.mailboxCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.mailboxCandidatesTable.refetch();
      await this.mailboxMembership.refresh();
      await this.mailboxLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.RulesEngineDestinationCodes',
      link: '/automation/rules-engine-destination-code',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as
      AutomationRulesEngineDestinationCode | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
    void this.mailboxPivot.init();
  }

  async onSave(value: AutomationRulesEngineDestinationCode): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/rules-engine-destination-code']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/automation/rules-engine-destination-code']);
  }
}
