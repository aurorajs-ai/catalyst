/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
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
import { lucideArrowRightLeft } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type AutomationStateMachineMachine,
  type AutomationStateMachineState,
  type AutomationStateMachineTransition,
  type AutomationStateMachineTransitionRole,
  type IamRole,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { getRoleStandaloneColumns, ROLE_LIST_CONFIG } from '../../../iam/role';
import {
  deleteMutation as stateMachineTransitionRoleDeleteMutation,
  getQuery as stateMachineTransitionRoleGetQuery,
  insertMutation as stateMachineTransitionRoleInsertMutation,
} from '../../state-machine-transition-role/data-access';
import { STATE_MACHINE_TRANSITION_DETAIL_CONFIG } from '../data-access/state-machine-transition.detail-config';
import { STATE_MACHINE_TRANSITION_LIST_CONFIG } from '../data-access/state-machine-transition.list-config';
import { StateMachineTransitionFormComponent } from './state-machine-transition-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    StateMachineTransitionFormComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucideArrowRightLeft }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideArrowRightLeft"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('automation.state-machine-transition.StateMachineTransition') }}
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
            form="state-machine-transition-form"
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
              {{ t('automation.state-machine-transition.StateMachineTransitionDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t('automation.state-machine-transition.StateMachineTransitionDetailsDescription')
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-state-machine-transition-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [machineOptions]="machineOptions()"
              [fromStateOptions]="fromStateOptions()"
              [toStateOptions]="toStateOptions()"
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
              <h3 hlmCardTitle>{{ t('automation.state-machine-transition.Roles') }}</h3>
            </div>
            <div hlmCardContent>
              <au-grid-select-multiple-elements
                [linkedData]="rolePivot.linked.data()"
                [linkedColumns]="roleLinkedColumns"
                [candidatesData]="rolePivot.candidates.data()"
                [candidatesColumns]="roleCandidatesColumns"
                [linkedIds]="rolePivot.membership.linkedIds()"
                [loading]="{
                  linked: rolePivot.linked.loading(),
                  candidates: rolePivot.candidates.loading(),
                }"
                [dialogTitle]="t('automation.state-machine-transition.Roles')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="rolePivot.setLinkedState($event)"
                (candidatesStateChange)="rolePivot.setCandidatesState($event)"
                (linkRequested)="rolePivot.link($event)"
                (unlinkRequested)="rolePivot.unlink($event)"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class StateMachineTransitionDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<AutomationStateMachineTransition>({
    listConfig: STATE_MACHINE_TRANSITION_LIST_CONFIG,
    detailConfig: STATE_MACHINE_TRANSITION_DETAIL_CONFIG,
  });

  // Role manager (decomposed atoms — see template comment):
  //   - roleMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - roleLinkedTable shows target rows filtered by linkedIds.
  //   - roleCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - rolePivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly roleLinkedColumns: DataTableColumnDef<IamRole>[] = getRoleStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly roleCandidatesColumns: DataTableColumnDef<IamRole>[] =
    getRoleStandaloneColumns({ translator: this.transloco });
  // Linked + candidates share the same target columns factory, so the FK
  // relations node and searchable column ids are identical for both tables.
  // Computed once and reused.
  private readonly roleRelations = getRelationsNode(this.roleLinkedColumns);
  private readonly roleSearchColumns = getSearchableColumnIds(this.roleLinkedColumns);
  private readonly roleList = useGraphqlList<IamRole>(ROLE_LIST_CONFIG);
  private readonly roleMembership = usePivotMembership<AutomationStateMachineTransitionRole>({
    pivotConfig: {
      getQuery: stateMachineTransitionRoleGetQuery,
      getKey: 'objects',
      insertMutation: stateMachineTransitionRoleInsertMutation,
      deleteMutation: stateMachineTransitionRoleDeleteMutation,
    },
    parentField: 'stateMachineTransitionId',
    childField: 'roleId',
    parentId: () => this.parentId(),
  });
  private readonly roleLinkedTable = usePaginatedDataTable<IamRole>({
    paginate: (input) =>
      // Short-circuit when membership is empty: an `id IN (...)` over an empty
      // set is wasteful and fragile (the empty/sentinel array breaks against the
      // UUID column), so we return an empty page locally instead.
      this.roleMembership.linkedIds().size === 0
        ? of({ count: 0, total: 0, rows: [] })
        : this.roleList.paginate(input),
    columns: this.roleLinkedColumns,
    searchableColumnIds: this.roleSearchColumns,
    constraint: () => ({
      id: { in: Array.from(this.roleMembership.linkedIds()) },
    }),
    relations: () => this.roleRelations,
  });
  private readonly roleCandidatesTable = usePaginatedDataTable<IamRole>({
    paginate: (input) => this.roleList.paginate(input),
    columns: this.roleCandidatesColumns,
    searchableColumnIds: this.roleSearchColumns,
    relations: () => this.roleRelations,
  });
  protected readonly rolePivot = {
    linked: this.roleLinkedTable,
    candidates: this.roleCandidatesTable,
    membership: this.roleMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.roleMembership.link(childIds);
      await this.roleLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.roleMembership.unlink(childIds);
      await this.roleLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.roleLinkedTable.sort.set(state.sorting);
      this.roleLinkedTable.pagination.set(state.pagination);
      this.roleLinkedTable.filters.set(state.columnFilters);
      this.roleLinkedTable.search.set(state.search);
      void this.roleLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.roleCandidatesTable.sort.set(state.sorting);
      this.roleCandidatesTable.pagination.set(state.pagination);
      this.roleCandidatesTable.filters.set(state.columnFilters);
      this.roleCandidatesTable.search.set(state.search);
      void this.roleCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.roleCandidatesTable.refetch();
      await this.roleMembership.refresh();
      await this.roleLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  readonly machineOptions = signal<AutomationStateMachineMachine[]>([]);
  readonly fromStateOptions = signal<AutomationStateMachineState[]>([]);
  readonly toStateOptions = signal<AutomationStateMachineState[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.StateMachineTransitions',
      link: '/automation/state-machine-transition',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: AutomationStateMachineTransition | null;
          machineOptions?: AutomationStateMachineMachine[];
          fromStateOptions?: AutomationStateMachineState[];
          toStateOptions?: AutomationStateMachineState[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.machineOptions.set(data?.machineOptions ?? []);
    this.fromStateOptions.set(data?.fromStateOptions ?? []);
    this.toStateOptions.set(data?.toStateOptions ?? []);
    void this.rolePivot.init();
  }

  async onSave(value: AutomationStateMachineTransition): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/state-machine-transition']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/automation/state-machine-transition']);
  }
}
