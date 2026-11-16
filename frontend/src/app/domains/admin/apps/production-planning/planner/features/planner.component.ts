import {
  CdkDrag,
  CdkDragPreview,
  CdkDropList,
  CdkDropListGroup,
  transferArrayItem,
  type CdkDragDrop,
} from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { listContainerClass, StatusBadge, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendarClock,
  lucideChevronDown,
  lucideFactory,
  lucideSearch,
  lucideUserPlus,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { GramsToKgPipe, PRODUCTION_ORDER_STATUS_COLORS, ProgressArc } from '../../shared';
import { PlannerAssignmentService } from '../data-access/planner-assignment.service';
import {
  computeCampaignProgress,
  computeUserAssignmentCounts,
  derivePlannerDropOutcome,
  filterAccountsByQuery,
  filterPositionsByQueryAndCenters,
  POOL_CONTAINER_ID,
} from '../data-access/planner.derive';
import type {
  PlannerData,
  PlannerOperatorAccount,
  PlannerPositionRaw,
} from '../data-access/planner.types';
import {
  PlannerProcessWeightsDialog,
  type PlannerProcessWeightsDialogContext,
} from './planner-process-weights-dialog.component';

// explicit width: the overlay pane shrinks to content, so a max-width alone never widens it
const PROCESS_WEIGHTS_DIALOG_CLASS = 'w-[min(92vw,28rem)] sm:max-w-none';

function initials(name: string | null, surname: string | null, fallback: string): string {
  const a = (name ?? '').charAt(0);
  const b = (surname ?? '').charAt(0);
  return (a + b || fallback.charAt(0) || '?').toUpperCase();
}

@Component({
  selector: 'production-planning-planner',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({
      lucideCalendarClock,
      lucideChevronDown,
      lucideFactory,
      lucideSearch,
      lucideUserPlus,
      lucideX,
    }),
  ],
  imports: [
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragPreview,
    DatePipe,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmPopoverImports,
    HlmCheckboxImports,
    ProgressArc,
    StatusBadge,
    GramsToKgPipe,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass"
    >
      <!-- Page header — same icon+title+subtitle pattern as every screen -->
      <div class="mb-2 flex items-center justify-between">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideCalendarClock"
              class="text-[1em]"
            />
            {{ t('production-planning.planner.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('production-planning.planner.Subtitle') }}
          </p>
        </div>
      </div>

      <div
        class="flex gap-4 rounded-lg border"
        cdkDropListGroup
      >
        <!-- LEFT: operator pool -->
        <div class="flex w-72 shrink-0 flex-col border-r">
          <div class="border-b p-3">
            <div class="relative">
              <ng-icon
                name="lucideSearch"
                class="text-muted-foreground absolute top-1/2 left-2.5 -translate-y-1/2 text-sm"
              />
              <input
                class="pl-8"
                [placeholder]="t('production-planning.planner.SearchOperators')"
                hlmInput
                (input)="userQuery.set($any($event.target).value)"
              />
            </div>
          </div>
          <div
            #poolList="cdkDropList"
            class="min-h-[4rem] flex-1 space-y-1 overflow-y-auto p-3"
            [cdkDropListData]="poolUsers()"
            [cdkDropListSortingDisabled]="true"
            [id]="poolContainerId"
            cdkDropList
            cdkDropListHasAnchor
            (cdkDropListDropped)="drop($event, poolContainerId)"
          >
            @for (account of filteredPoolUsers(); track account.id) {
              <div
                class="hover:bg-muted flex cursor-grab items-center gap-2 rounded-md p-2 active:cursor-grabbing"
                [cdkDragData]="account"
                cdkDrag
              >
                <span class="relative inline-flex shrink-0">
                  <span
                    class="bg-primary text-primary-foreground inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold"
                  >
                    {{ initialsOf(account) }}
                  </span>
                  @if (userAssignmentCount().get(account.id); as count) {
                    <span
                      class="bg-destructive text-destructive-foreground absolute -top-1 -left-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold"
                    >
                      {{ count }}
                    </span>
                  }
                </span>
                <span class="truncate text-sm font-medium">
                  {{ account.name ?? account.username }} {{ account.surname ?? '' }}
                </span>

                <div
                  *cdkDragPreview
                  class="bg-card flex items-center gap-2 rounded-md border p-2 shadow-lg"
                >
                  <span
                    class="bg-primary text-primary-foreground inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold"
                  >
                    {{ initialsOf(account) }}
                  </span>
                  <span class="text-sm font-medium">{{ account.name }} {{ account.surname }}</span>
                </div>
              </div>
            }
            @if (filteredPoolUsers().length === 0) {
              <p class="text-muted-foreground py-4 text-center text-sm">
                {{ t('production-planning.planner.NoOperatorsAvailable') }}
              </p>
            }
          </div>
        </div>

        <!-- RIGHT: positions grid -->
        <div class="flex flex-1 flex-col overflow-hidden">
          <div class="flex items-center gap-2 border-b p-3">
            <div class="relative flex-1">
              <ng-icon
                name="lucideSearch"
                class="text-muted-foreground absolute top-1/2 left-2.5 -translate-y-1/2 text-sm"
              />
              <input
                class="w-full max-w-sm pl-8"
                [placeholder]="t('production-planning.planner.SearchPositions')"
                hlmInput
                (input)="positionQuery.set($any($event.target).value)"
              />
            </div>

            <hlm-popover align="end">
              <button
                class="relative"
                hlmPopoverTrigger
                hlmBtn
                variant="outline"
                size="sm"
              >
                <ng-icon
                  name="lucideFactory"
                  class="mr-1"
                />
                {{ t('production-planning.planner.Center') }}
                @if (selectedCenterIds().size > 0) {
                  <span
                    class="bg-primary text-primary-foreground ml-1.5 inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold"
                  >
                    {{ selectedCenterIds().size }}
                  </span>
                }
                <ng-icon
                  name="lucideChevronDown"
                  class="ml-1"
                />
              </button>
              <hlm-popover-content
                *hlmPopoverPortal
                class="w-64 gap-1 p-2"
              >
                @for (center of productionCenters(); track center.id) {
                  <label
                    class="hover:bg-muted flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm"
                  >
                    <hlm-checkbox
                      [checked]="isCenterSelected(center.id)"
                      (checkedChange)="toggleCenter(center.id)"
                    />
                    {{ center.name }}
                  </label>
                }
                @if (selectedCenterIds().size > 0) {
                  <button
                    class="text-primary w-full px-2 pt-1 text-left text-xs font-medium"
                    (click)="selectedCenterIds.set(emptySet)"
                  >
                    {{ t('production-planning.planner.ClearFilter') }}
                  </button>
                }
              </hlm-popover-content>
            </hlm-popover>
          </div>

          <div class="columns-[300px] gap-4 [column-gap:1rem] overflow-y-auto p-4">
            @for (position of filteredPositions(); track position.id) {
              <div class="bg-card mb-4 break-inside-avoid rounded-xl border p-4">
                <div class="mb-3 flex items-start justify-between gap-2">
                  <div class="min-w-0 flex-1">
                    <div class="text-sm font-semibold">{{ position.code }}</div>
                    @if (position.productionOrderHeader.estimatedEndDate) {
                      <div class="text-muted-foreground mt-0.5 text-xs">
                        {{ position.productionOrderHeader.estimatedEndDate | date: 'mediumDate' }}
                      </div>
                    }
                  </div>
                  <au-status-badge
                    [status]="position.status"
                    [colors]="statusColors"
                    prefix="production-planning.production-order-position.Status"
                  />
                </div>

                <div class="mb-3 flex items-center justify-between gap-3">
                  <div class="min-w-0 flex-1 text-xs">
                    @if (position.productionOrderHeader.product; as product) {
                      <div class="mb-1 truncate text-sm font-medium">
                        {{ product.name }}
                        @if (product.reference) {
                          <span class="text-muted-foreground font-normal">
                            ({{ product.reference }})
                          </span>
                        }
                      </div>
                    }
                    <div class="text-muted-foreground space-y-0.5">
                      <div>
                        {{ t('production-planning.production-order-position.Batch') }}:
                        {{ position.batch }}
                      </div>
                      <div>{{ position.totalWeight | gramsToKg }} kg</div>
                      <div>{{ position.productionOrderHeader.productionCenter?.name }}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="focus-visible:ring-ring/50 grid size-16 shrink-0 cursor-pointer place-items-center rounded-full transition-shadow duration-300 outline-none hover:shadow-[0_0_8px_1px_color-mix(in_oklab,var(--foreground)_18%,transparent)] focus-visible:ring-[3px]"
                    [attr.aria-label]="
                      t('production-planning.planner.ProcessWeightsOpen', {
                        code: position.code ?? '',
                        percent: campaignProgress(position),
                      })
                    "
                    (click)="openProcessWeights(position)"
                  >
                    <production-planning-progress-arc
                      [value]="campaignProgress(position)"
                      [size]="64"
                    />
                  </button>
                </div>

                <div
                  class="border-muted min-h-10 rounded-md border border-dashed p-1 transition-colors"
                  [id]="position.id"
                  [cdkDropListData]="position.accounts"
                  [cdkDropListSortingDisabled]="true"
                  cdkDropList
                  (cdkDropListDropped)="drop($event, position.id)"
                >
                  @if (position.accounts.length > 0) {
                    <div class="flex flex-wrap gap-1.5">
                      @for (account of position.accounts; track account.id) {
                        <div
                          class="bg-muted flex cursor-grab items-center gap-1 rounded-full py-0.5 pr-1 pl-0.5 active:cursor-grabbing"
                          [cdkDragData]="account"
                          cdkDrag
                        >
                          <span
                            class="bg-primary text-primary-foreground inline-flex size-5 items-center justify-center rounded-full text-[10px] font-semibold"
                          >
                            {{ initialsOf(account) }}
                          </span>
                          <span class="text-xs">
                            {{ account.name ?? account.username }} {{ account.surname ?? '' }}
                          </span>
                          <button
                            class="hover:bg-background rounded-full p-0.5"
                            (click)="removeUserFromPosition(position.id, account.id)"
                          >
                            <ng-icon
                              name="lucideX"
                              class="text-[10px]"
                            />
                          </button>
                        </div>
                      }
                    </div>
                  } @else {
                    <div
                      class="text-muted-foreground flex items-center justify-center gap-1.5 p-1.5 text-xs"
                    >
                      <ng-icon name="lucideUserPlus" />
                      {{ t('production-planning.planner.DropOperatorsHere') }}
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          @if (filteredPositions().length === 0) {
            <div class="text-muted-foreground py-12 text-center text-sm">
              {{ t('production-planning.planner.NoPositionsMatchYourSearch') }}
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export default class PlannerComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly assignment = inject(PlannerAssignmentService);
  private readonly transloco = inject(TranslocoService);
  private readonly dialog = inject(HlmDialogService);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly poolContainerId = POOL_CONTAINER_ID;
  protected readonly statusColors = PRODUCTION_ORDER_STATUS_COLORS;
  protected readonly emptySet = new Set<string>();

  private readonly initialData = this.route.snapshot.data['data'] as PlannerData;

  poolUsers = signal<PlannerOperatorAccount[]>(this.initialData.operatorAccounts);
  positions = signal<PlannerPositionRaw[]>(this.initialData.positions);
  productionCenters = signal(this.initialData.productionCenters);
  userQuery = signal('');
  positionQuery = signal('');
  selectedCenterIds = signal<Set<string>>(new Set());

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ProductionPlanning' },
    { translation: 'navigation.Planner' },
  ]);

  userAssignmentCount = computed(() =>
    computeUserAssignmentCounts(
      this.positions().map((p) => ({
        id: p.id,
        code: p.code,
        batch: p.batch,
        productName: p.productionOrderHeader.product?.name ?? null,
        productReference: p.productionOrderHeader.product?.reference ?? null,
        productionOrderHeaderId: p.productionOrderHeaderId,
        productionCenterId: p.productionOrderHeader.productionCenterId,
        accountIds: p.accounts.map((a) => a.id),
      })),
    ),
  );

  filteredPoolUsers = computed(() => filterAccountsByQuery(this.poolUsers(), this.userQuery()));

  filteredPositions = computed(() =>
    filterPositionsByQueryAndCenters(
      this.positions().map((p) => ({
        id: p.id,
        code: p.code,
        batch: p.batch,
        productName: p.productionOrderHeader.product?.name ?? null,
        productReference: p.productionOrderHeader.product?.reference ?? null,
        productionOrderHeaderId: p.productionOrderHeaderId,
        productionCenterId: p.productionOrderHeader.productionCenterId,
        accountIds: p.accounts.map((a) => a.id),
      })),
      this.positionQuery(),
      this.selectedCenterIds(),
    ).map((slim) => this.positions().find((p) => p.id === slim.id)!),
  );

  protected initialsOf(account: PlannerOperatorAccount): string {
    return initials(account.name, account.surname, account.username);
  }

  protected campaignProgress(position: PlannerPositionRaw): number {
    return computeCampaignProgress(
      position.productionOrderHeader.totalProcessedWeight,
      position.productionOrderHeader.totalEstimatedWeight,
    );
  }

  protected openProcessWeights(position: PlannerPositionRaw): void {
    const context: PlannerProcessWeightsDialogContext = {
      positionId: position.id,
      positionCode: position.code,
      productName: position.productionOrderHeader.product?.name ?? null,
    };
    this.dialog.open(PlannerProcessWeightsDialog, {
      contentClass: PROCESS_WEIGHTS_DIALOG_CLASS,
      context,
    });
  }

  protected toggleCenter(centerId: string): void {
    this.selectedCenterIds.update((ids) => {
      const next = new Set(ids);
      next.has(centerId) ? next.delete(centerId) : next.add(centerId);
      return next;
    });
  }

  protected isCenterSelected(centerId: string): boolean {
    return this.selectedCenterIds().has(centerId);
  }

  protected drop<T extends { id: string }>(event: CdkDragDrop<T[]>, toContainerId: string): void {
    const fromContainerId = event.previousContainer.id;
    const accountId = event.item.data.id;
    const targetAssignedAccountIds =
      toContainerId === this.poolContainerId ? [] : event.container.data.map((a) => a.id);

    const outcome = derivePlannerDropOutcome({
      fromContainerId,
      toContainerId,
      accountId,
      targetAssignedAccountIds,
    });

    switch (outcome.kind) {
      case 'noop':
        return;
      case 'already-assigned':
        toast.warning(this.transloco.translate('production-planning.planner.AlreadyAssigned'));
        return;
      case 'assign':
        this.assignment.assign(outcome.accountId, outcome.productionOrderPositionId).subscribe();
        // The pool is the full roster, not a source list: an operator can work on many
        // positions, so only the target position gains the account. `transferArrayItem`
        // would splice it out of the array `poolUsers()` holds and hide it for good.
        event.container.data.splice(event.currentIndex, 0, event.item.data);
        break;
      case 'unassign':
        this.assignment.unassign(outcome.accountId, outcome.productionOrderPositionId).subscribe();
        event.previousContainer.data.splice(event.previousIndex, 1);
        break;
      case 'move':
        this.assignment
          .unassign(outcome.accountId, outcome.fromProductionOrderPositionId)
          .subscribe();
        this.assignment.assign(outcome.accountId, outcome.toProductionOrderPositionId).subscribe();
        transferArrayItem(
          event.previousContainer.data,
          event.container.data,
          event.previousIndex,
          event.currentIndex,
        );
        break;
    }

    this.positions.update((positions) => [...positions]);
  }

  protected removeUserFromPosition(productionOrderPositionId: string, accountId: string): void {
    this.assignment.unassign(accountId, productionOrderPositionId).subscribe();

    const position = this.positions().find((p) => p.id === productionOrderPositionId);
    if (!position) return;

    const idx = position.accounts.findIndex((a) => a.id === accountId);
    if (idx === -1) return;

    position.accounts.splice(idx, 1);
    this.positions.update((positions) => [...positions]);
  }
}
