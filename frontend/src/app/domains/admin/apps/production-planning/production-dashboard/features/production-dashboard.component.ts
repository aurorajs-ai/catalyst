import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
  type OnDestroy,
  type OnInit,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { listContainerClass, StatusBadge, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideClipboardList,
  lucideKanbanSquare,
  lucidePanelLeftClose,
  lucidePanelLeftOpen,
  lucideSearch,
  lucideWifi,
  lucideWifiOff,
  lucideX,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { hlm } from '@spartan-ng/helm/utils';
import type { Subscription } from 'rxjs';
import {
  FinishEventFlowService,
  GramsToKgPipe,
  PRODUCTION_ORDER_STATUS_COLORS,
} from '../../shared';
import { parsePositionEquipments } from '../data-access/event-form.derive';
import { ProductionDashboardSocketService } from '../data-access/production-dashboard-socket.service';
import { ProductionDashboardService } from '../data-access/production-dashboard.service';
import type {
  DashboardPosition,
  DashboardPositionEvent,
  DashboardProcess,
  ProductionDashboardResolvedData,
} from '../data-access/production-dashboard.types';
import { BatchDetailSheetComponent } from './batch-detail-sheet.component';
import { EventFormSheetComponent, type NewEventSelection } from './event-form-sheet.component';
import { EventListComponent } from './event-list.component';

@Component({
  selector: 'production-planning-production-dashboard',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({
      lucideClipboardList,
      lucideKanbanSquare,
      lucidePanelLeftClose,
      lucidePanelLeftOpen,
      lucideSearch,
      lucideWifi,
      lucideWifiOff,
      lucideX,
    }),
  ],
  imports: [
    NgTemplateOutlet,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmInputImports,
    HlmAlertDialogImports,
    HlmSheetImports,
    GramsToKgPipe,
    StatusBadge,
    BatchDetailSheetComponent,
    EventFormSheetComponent,
    EventListComponent,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      [class]="containerClass"
    >
      <!-- Page header — same icon+title+subtitle pattern as every screen -->
      <div class="mb-2 flex items-center justify-between gap-4">
        <div class="hidden md:block">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideKanbanSquare"
              class="text-[1em]"
            />
            {{ t('production-planning.dashboard.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('production-planning.dashboard.Subtitle') }}
          </p>
        </div>
        <!-- Mobile: the batch list lives in a sheet so the events take the whole screen -->
        <button
          class="min-w-0 px-4 md:hidden"
          hlmBtn
          variant="outline"
          (click)="batchSheetOpen.set(true)"
        >
          <ng-icon name="lucidePanelLeftOpen" />
          <span class="truncate text-sm">
            {{ selectedBatch()?.code ?? t('production-planning.dashboard.Batches') }}
          </span>
        </button>
        <div
          class="ml-auto flex shrink-0 items-center gap-1.5 text-sm"
          [class.text-muted-foreground]="!socket.connected()"
        >
          <ng-icon [name]="socket.connected() ? 'lucideWifi' : 'lucideWifiOff'" />
          {{
            socket.connected()
              ? t('production-planning.dashboard.Live')
              : t('production-planning.dashboard.Offline')
          }}
        </div>
      </div>

      <ng-template #batchList>
        <div class="border-b p-3">
          <div class="relative">
            <ng-icon
              name="lucideSearch"
              class="text-muted-foreground absolute top-1/2 left-2.5 -translate-y-1/2 text-base md:text-sm"
            />
            <input
              class="h-11 pr-9 pl-8 text-lg md:h-9 md:text-sm"
              [placeholder]="t('production-planning.dashboard.SearchBatch')"
              [value]="searchQuery()"
              hlmInput
              (input)="searchQuery.set($any($event.target).value)"
            />
            @if (searchQuery()) {
              <button
                type="button"
                class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 absolute top-1/2 right-3 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-xs transition-colors"
                [attr.aria-label]="t('ClearSearch')"
                (click)="searchQuery.set('')"
              >
                <ng-icon name="lucideX" />
              </button>
            }
          </div>
        </div>
        <div class="flex-1 overflow-y-auto">
          @for (position of filteredPositions(); track position.id) {
            <button
              class="hover:bg-muted/60 flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-4 text-left md:flex-nowrap md:gap-3"
              [class.bg-muted]="selectedBatch()?.id === position.id"
              (click)="selectBatch(position)"
            >
              <!-- The status sits on the weight row below md and on the code row from md: either way the product and the batch keep the full width up to the right edge. Two badges, one per breakpoint, because no single flex order puts it in both places -->
              <span
                class="text-muted-foreground md:bg-muted order-1 text-base font-semibold md:order-none md:flex md:size-14 md:shrink-0 md:items-center md:justify-center md:rounded-full md:text-center md:text-xs"
              >
                {{ position.totalEstimatedWeight | gramsToKg }} kg
              </span>
              <span class="order-3 min-w-0 basis-full md:order-none md:flex-1 md:basis-auto">
                <span class="flex items-center gap-2">
                  <span class="min-w-0 flex-1 truncate text-lg font-semibold md:text-base">
                    {{ position.code }}
                  </span>
                  @if (position.status) {
                    <span class="hidden shrink-0 md:block">
                      <au-status-badge
                        [status]="position.status"
                        [colors]="statusColors"
                        prefix="production-planning.production-order-position.Status"
                      />
                    </span>
                  }
                </span>
                <span class="text-muted-foreground block truncate text-base md:text-sm">
                  {{ position.productionOrderHeader?.product?.name }}
                </span>
                @if (position.batch) {
                  <span class="text-muted-foreground block truncate text-base md:text-sm">
                    {{ t('production-planning.dashboard.Batch') }}: {{ position.batch }}
                  </span>
                }
              </span>
              @if (position.status) {
                <span class="order-2 ml-auto md:hidden">
                  <au-status-badge
                    [status]="position.status"
                    [colors]="statusColors"
                    prefix="production-planning.production-order-position.Status"
                  />
                </span>
              }
            </button>
          } @empty {
            <div class="text-muted-foreground flex flex-col items-center py-12 text-sm">
              <ng-icon
                name="lucideClipboardList"
                class="mb-2 text-4xl opacity-40"
              />
              {{ t('production-planning.dashboard.NoBatches') }}
            </div>
          }
        </div>
      </ng-template>

      <div class="flex overflow-hidden rounded-lg border">
        <!-- Collapsed batch-list toggle rail -->
        @if (!batchListOpen()) {
          <div class="hidden shrink-0 flex-col items-center border-r p-2 md:flex">
            <button
              hlmBtn
              variant="ghost"
              size="icon-sm"
              (click)="batchListOpen.set(true)"
            >
              <ng-icon name="lucidePanelLeftOpen" />
            </button>
          </div>
        }

        <!-- LEFT: batch list -->
        @if (batchListOpen()) {
          <div class="hidden w-80 shrink-0 flex-col border-r md:flex">
            <div class="flex items-center gap-2 p-3 pb-0">
              <button
                hlmBtn
                variant="ghost"
                size="icon-sm"
                (click)="batchListOpen.set(false)"
              >
                <ng-icon name="lucidePanelLeftClose" />
              </button>
              <span class="font-semibold">{{ t('production-planning.dashboard.Batches') }}</span>
            </div>
            <ng-container [ngTemplateOutlet]="batchList" />
          </div>
        }

        <!-- CENTER: events of ALL the operator's live batches (BR-PROD-EVENT-002) — selecting a batch does not filter this list -->
        <div class="min-h-[60vh] flex-1 overflow-hidden">
          <production-planning-event-list
            [events]="events()"
            (finishRequested)="onFinishEvent($event)"
            (deleteRequested)="requestDeleteEvent($event)"
          />
        </div>
      </div>

      <!-- Batch list sheet (mobile). The dividers use a lighter colour: in the dark theme --border is almost the sheet's --popover background and the lines vanish -->
      <hlm-sheet
        [state]="batchSheetOpen() ? 'open' : 'closed'"
        side="left"
        (closed)="batchSheetOpen.set(false)"
      >
        <hlm-sheet-content
          *hlmSheetPortal="let ctx"
          class="[&_.border-b]:border-foreground/10 flex w-full flex-col gap-0 p-0 [&>button]:size-10 [&>button_ng-icon]:text-2xl!"
        >
          <hlm-sheet-header class="pb-0.5 md:pb-4">
            <h2
              class="text-3xl md:text-sm"
              hlmSheetTitle
            >
              {{ t('production-planning.dashboard.Batches') }}
            </h2>
          </hlm-sheet-header>
          <ng-container [ngTemplateOutlet]="batchList" />
        </hlm-sheet-content>
      </hlm-sheet>

      <!-- Batch detail sheet (left) -->
      <production-planning-batch-detail-sheet
        [open]="batchDetailOpen()"
        [batch]="selectedBatch()"
        [rooms]="resolvedData.rooms"
        (closed)="batchDetailOpen.set(false)"
        (newEventRequested)="openEventForm()"
      />

      <!-- New event sheet (right) -->
      <production-planning-event-form-sheet
        [open]="eventFormOpen()"
        [batchId]="selectedBatch()?.id ?? null"
        [processes]="processes()"
        [rooms]="batchRooms()"
        [equipments]="batchEquipments()"
        (closed)="eventFormOpen.set(false)"
        (createRequested)="onCreateEvent($event)"
      />

      <!-- Delete confirmation -->
      <hlm-alert-dialog>
        <hlm-alert-dialog-content
          *hlmAlertDialogPortal="let ctx"
          class="w-[min(92vw,32rem)] sm:max-w-none"
        >
          <hlm-alert-dialog-header>
            <h3 hlmAlertDialogTitle>{{ t('production-planning.dashboard.DeleteEventTitle') }}</h3>
            <p hlmAlertDialogDescription>
              {{ t('production-planning.dashboard.DeleteEventMessage') }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer class="mt-2 flex flex-row gap-2">
            <button
              class="h-12 flex-1"
              hlmAlertDialogCancel
              (click)="eventPendingDelete.set(null); ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              class="h-12 flex-1"
              hlmAlertDialogAction
              (click)="confirmDeleteEvent(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class ProductionDashboardComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly dashboardService = inject(ProductionDashboardService);
  private readonly finishEventFlow = inject(FinishEventFlowService);
  private readonly transloco = inject(TranslocoService);
  protected readonly socket = inject(ProductionDashboardSocketService);

  // No side padding on mobile: the layout's own gutter is enough, the events need the width.
  protected readonly containerClass = hlm(listContainerClass('standalone'), 'px-0');
  protected readonly statusColors = PRODUCTION_ORDER_STATUS_COLORS;
  protected readonly resolvedData = this.route.snapshot.data[
    'data'
  ] as ProductionDashboardResolvedData;

  protected readonly searchQuery = signal('');
  protected readonly selectedBatch = signal<DashboardPosition | null>(null);
  protected readonly events = signal<DashboardPositionEvent[]>([]);
  protected readonly processes = signal<DashboardProcess[]>([]);
  protected readonly batchListOpen = signal(true);
  protected readonly batchSheetOpen = signal(false);
  protected readonly batchDetailOpen = signal(false);
  protected readonly eventFormOpen = signal(false);
  protected readonly eventPendingDelete = signal<DashboardPositionEvent | null>(null);

  private readonly deleteDialog = viewChild(HlmAlertDialog);

  /** In-flight `getEventsForPositions` request, so a late response for a stale id set can never overwrite a newer one. */
  private eventsSubscription: Subscription | undefined;

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ProductionPlanning' },
    { translation: 'navigation.ProductionDashboard' },
  ]);

  protected readonly filteredPositions = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const positions = this.socket.positions();
    if (!q) return positions;
    return positions.filter(
      (p) =>
        p.code?.toLowerCase().includes(q) ||
        p.batch?.toLowerCase().includes(q) ||
        p.productionOrderHeader?.code?.toLowerCase().includes(q),
    );
  });

  /** Rooms of the selected batch (its `roomIds` resolved against the full catalog). */
  protected readonly batchRooms = computed(() => {
    const roomIds = new Set(this.selectedBatch()?.roomIds ?? []);
    if (roomIds.size === 0) return [];
    return this.resolvedData.rooms.filter((room) => roomIds.has(room.id));
  });

  protected readonly batchEquipments = computed(() =>
    parsePositionEquipments(this.selectedBatch()?.equipments),
  );

  /** All the operator's live position ids (unfiltered by the search box) — the event-list scope (BR-PROD-EVENT-002). */
  private readonly liveIds = computed(() => this.socket.positions().map((position) => position.id));

  /**
   * Stable string key for the CURRENT SET of live ids. A `computed()` only
   * propagates to its consumers when its VALUE changes (`===`), so an effect
   * reading this key re-runs on a set change (a position joining/leaving the
   * socket feed) but not on every field-only `positions:refresh` push.
   */
  private readonly liveIdsKey = computed(() => [...this.liveIds()].sort().join('|'));

  constructor() {
    effect(() => {
      this.liveIdsKey();
      // The effect must re-run ONLY on a set change (liveIdsKey, tracked above) —
      // refreshEvents() also reads liveIds() to build the query, and that read
      // must NOT be tracked, or every `positions:refresh` push (a new array,
      // same set) would re-trigger this effect too.
      untracked(() => this.refreshEvents());
    });
  }

  ngOnInit(): void {
    this.socket.connect();
  }

  ngOnDestroy(): void {
    this.socket.disconnect();
  }

  /** Fixes which batch a new event is created on — it does NOT filter the event list (BR-PROD-EVENT-002). */
  protected selectBatch(position: DashboardPosition): void {
    this.selectedBatch.set(position);
    this.batchSheetOpen.set(false);
    this.eventFormOpen.set(false);
    this.batchDetailOpen.set(true);
  }

  protected openEventForm(): void {
    const positionId = this.selectedBatch()?.id;
    if (!positionId) return;
    this.batchDetailOpen.set(false);
    this.processes.set([]);
    this.dashboardService
      .getProcessesForPosition(positionId)
      .subscribe((processes) => this.processes.set(processes));
    this.eventFormOpen.set(true);
  }

  protected onCreateEvent(selection: NewEventSelection): void {
    const positionId = this.selectedBatch()?.id;
    if (!positionId) return;

    this.dashboardService
      .createEvent({
        id: crypto.randomUUID(),
        productionOrderPositionId: positionId,
        // typeStop is non-nullable with default WORK_STOP (schema); the real
        // reason is set at finish time by the finish-production flow.
        typeStop: 'WORK_STOP' as never,
        startAt: new Date().toISOString(),
        processId: selection.processId,
        roomId: selection.roomId ?? undefined,
        equipmentId: selection.equipmentId ?? undefined,
      })
      .subscribe(() => {
        this.eventFormOpen.set(false);
        toast.success(this.transloco.translate('production-planning.dashboard.EventCreated'));
        this.refreshEvents();
      });
  }

  protected onFinishEvent(event: DashboardPositionEvent): void {
    this.finishEventFlow.start(event).subscribe(() => {
      toast.success(this.transloco.translate('production-planning.dashboard.EventFinished'));
      this.refreshEvents();
    });
  }

  protected requestDeleteEvent(event: DashboardPositionEvent): void {
    this.eventPendingDelete.set(event);
    this.deleteDialog()?.open();
  }

  protected confirmDeleteEvent(): void {
    const event = this.eventPendingDelete();
    if (!event) return;
    this.eventPendingDelete.set(null);
    this.dashboardService.deleteEventById(event.id).subscribe(() => {
      toast.success(this.transloco.translate('production-planning.dashboard.EventDeleted'));
      this.refreshEvents();
    });
  }

  /**
   * Reloads the events of ALL the operator's live positions (BR-PROD-EVENT-002).
   * With none, skips the query and clears the list. Cancels any in-flight request
   * first — otherwise a late response for a stale id set could overwrite a newer one.
   */
  private refreshEvents(): void {
    this.eventsSubscription?.unsubscribe();
    const positionIds = this.liveIds();
    if (positionIds.length === 0) {
      this.eventsSubscription = undefined;
      this.events.set([]);
      return;
    }
    this.eventsSubscription = this.dashboardService
      .getEventsForPositions(positionIds)
      .subscribe((events) => this.events.set(events));
  }
}
