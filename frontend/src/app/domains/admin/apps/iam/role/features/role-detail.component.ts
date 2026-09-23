/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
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
import { lucideUsers } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type IamPermission,
  type IamPermissionRole,
  type IamRole,
} from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { getPermissionStandaloneColumns, PERMISSION_LIST_CONFIG } from '../../permission';
import {
  deleteMutation as permissionRoleDeleteMutation,
  getQuery as permissionRoleGetQuery,
  insertMutation as permissionRoleInsertMutation,
} from '../../permission-role/data-access/permission-role.graphql';
import { ROLE_DETAIL_CONFIG } from '../data-access/role.detail-config';
import { ROLE_LIST_CONFIG } from '../data-access/role.list-config';
import { RoleFormComponent } from './role-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    RoleFormComponent,
    GridSelectMultipleElements,
  ],
  providers: [provideIcons({ lucideUsers }), provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideUsers"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('iam.role.Role') }}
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
            form="role-form"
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
            <h3 hlmCardTitle>{{ t('iam.role.RoleDetails') }}</h3>
            <p hlmCardDescription>{{ t('iam.role.RoleDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-role-form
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
              <h3 hlmCardTitle>{{ t('iam.role.Permissions') }}</h3>
            </div>
            <div hlmCardContent>
              <!-- dPermissions es una instantánea denormalizada en la cuenta, recalculada solo al
                   emitir el token. Vincular aquí NO se ve hasta reiniciar sesión, y sin este aviso
                   parece un defecto de la pantalla que filtra por permiso. -->
              <p class="text-muted-foreground mb-4 text-sm">
                {{ t('iam.role.PermissionsSessionRestartNotice') }}
              </p>
              <au-grid-select-multiple-elements
                [linkedData]="permissionPivot.linked.data()"
                [linkedColumns]="permissionLinkedColumns"
                [candidatesData]="permissionPivot.candidates.data()"
                [candidatesColumns]="permissionCandidatesColumns"
                [linkedIds]="permissionPivot.membership.linkedIds()"
                [loading]="{
                  linked: permissionPivot.linked.loading(),
                  candidates: permissionPivot.candidates.loading(),
                }"
                [dialogTitle]="t('iam.role.Permissions')"
                [linkButtonLabel]="t('Link')"
                [bulkUnlinkButtonLabel]="t('UnlinkSelected')"
                [rowUnlinkActionLabel]="t('Unlink')"
                [searchPlaceholder]="t('SearchPlaceholder')"
                [emptyLinkedMessage]="t('NoLinkedItems')"
                [emptyCandidatesMessage]="t('NoCandidates')"
                (linkedStateChange)="permissionPivot.setLinkedState($event)"
                (candidatesStateChange)="permissionPivot.setCandidatesState($event)"
                (linkRequested)="permissionPivot.link($event)"
                (unlinkRequested)="permissionPivot.unlink($event)"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class RoleDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<IamRole>({
    listConfig: ROLE_LIST_CONFIG,
    detailConfig: ROLE_DETAIL_CONFIG,
  });

  // Permission manager (decomposed atoms — see template comment):
  //   - permissionMembership tracks linkedIds + provides link/unlink to the pivot table.
  //   - permissionLinkedTable shows target rows filtered by linkedIds.
  //   - permissionCandidatesTable shows all target rows (the manager
  //     widget disables already-linked entries via [linkedIds]).
  //   - permissionPivot bundles the three atoms into the contract the
  //     manager widget consumes (linked / candidates / membership / link / unlink).
  protected readonly permissionLinkedColumns: DataTableColumnDef<IamPermission>[] =
    getPermissionStandaloneColumns({ translator: this.transloco });
  // The assignment dialog only needs to identify each permission, so it hides
  // rowId and roles (the other factory consumers keep them).
  protected readonly permissionCandidatesColumns: DataTableColumnDef<IamPermission>[] =
    getPermissionStandaloneColumns({ translator: this.transloco }).filter(
      (c) => c.id !== 'rowId' && c.id !== 'roles.name',
    );
  // The linked columns are a superset of the candidates columns, so their FK
  // relations node serves both tables. Search ids stay per table: a search must
  // not match a column the dialog does not show.
  private readonly permissionRelations = getRelationsNode(this.permissionLinkedColumns);
  private readonly permissionSearchColumns = getSearchableColumnIds(this.permissionLinkedColumns);
  private readonly permissionCandidatesSearchColumns = getSearchableColumnIds(
    this.permissionCandidatesColumns,
  );
  private readonly permissionList = useGraphqlList<IamPermission>(PERMISSION_LIST_CONFIG);
  private readonly permissionMembership = usePivotMembership<IamPermissionRole>({
    pivotConfig: {
      getQuery: permissionRoleGetQuery,
      getKey: 'objects',
      insertMutation: permissionRoleInsertMutation,
      deleteMutation: permissionRoleDeleteMutation,
    },
    parentField: 'roleId',
    childField: 'permissionId',
    parentId: () => this.parentId(),
  });
  private readonly permissionLinkedTable = usePaginatedDataTable<IamPermission>({
    paginate: (input) =>
      // Short-circuit when membership is empty: an `id IN (...)` over an empty
      // set is wasteful and fragile (the empty/sentinel array breaks against the
      // UUID column), so we return an empty page locally instead.
      this.permissionMembership.linkedIds().size === 0
        ? of({ count: 0, total: 0, rows: [] })
        : this.permissionList.paginate(input),
    columns: this.permissionLinkedColumns,
    searchableColumnIds: this.permissionSearchColumns,
    constraint: () => ({
      id: { in: Array.from(this.permissionMembership.linkedIds()) },
    }),
    relations: () => this.permissionRelations,
  });
  private readonly permissionCandidatesTable = usePaginatedDataTable<IamPermission>({
    paginate: (input) => this.permissionList.paginate(input),
    columns: this.permissionCandidatesColumns,
    searchableColumnIds: this.permissionCandidatesSearchColumns,
    relations: () => this.permissionRelations,
  });
  protected readonly permissionPivot = {
    linked: this.permissionLinkedTable,
    candidates: this.permissionCandidatesTable,
    membership: this.permissionMembership,
    link: async (childIds: string[]): Promise<void> => {
      await this.permissionMembership.link(childIds);
      await this.permissionLinkedTable.refetch();
    },
    unlink: async (childIds: string[]): Promise<void> => {
      await this.permissionMembership.unlink(childIds);
      await this.permissionLinkedTable.refetch();
    },
    // Set the atoms DIRECTLY instead of via setSearch/setFilters: those
    // wrappers reset pagination (a convenience for user-initiated search),
    // but the widget already sends the pagination it wants in `state.pagination`.
    // `set()` doesn't fire TanStack's change callbacks, so refetch once
    // manually with the final state.
    setLinkedState: (state: ServerTableState): void => {
      this.permissionLinkedTable.sort.set(state.sorting);
      this.permissionLinkedTable.pagination.set(state.pagination);
      this.permissionLinkedTable.filters.set(state.columnFilters);
      this.permissionLinkedTable.search.set(state.search);
      void this.permissionLinkedTable.refetch();
    },
    setCandidatesState: (state: ServerTableState): void => {
      this.permissionCandidatesTable.sort.set(state.sorting);
      this.permissionCandidatesTable.pagination.set(state.pagination);
      this.permissionCandidatesTable.filters.set(state.columnFilters);
      this.permissionCandidatesTable.search.set(state.search);
      void this.permissionCandidatesTable.refetch();
    },
    init: async (): Promise<void> => {
      // SEQUENTIAL on purpose: linkedTable reads membership.linkedIds(), so
      // refetching it before membership is populated hits the empty-set guard
      // above and shows no rows even though links exist. Refresh membership
      // first, then linked. Candidates has no membership constraint, so it
      // refetches in parallel.
      const candidatesPromise = this.permissionCandidatesTable.refetch();
      await this.permissionMembership.refresh();
      await this.permissionLinkedTable.refetch();
      await candidatesPromise;
    },
  };

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Roles', link: '/iam/role' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as IamRole | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
    void this.permissionPivot.init();
  }

  async onSave(value: IamRole): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/iam/role']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/iam/role']);
  }
}
