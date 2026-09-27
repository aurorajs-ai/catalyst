import { DatePipe } from '@angular/common';
import { Component, computed, effect, input, output, signal, type OnDestroy } from '@angular/core';
import { StatusBadge } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideClipboardList, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  formatSecondsAsHms,
  GramsToKgPipe,
  PRODUCTION_EVENT_STATUS_COLORS,
  PRODUCTION_EVENT_TYPE_STOP_COLORS,
  SecondsToHmsPipe,
} from '../../shared';
import {
  computeLiveCounters,
  formatEventPositionContext,
  sortDashboardEvents,
} from '../data-access/production-dashboard.derive';
import type { DashboardPositionEvent } from '../data-access/production-dashboard.types';

/**
 * Events of ALL the operator's live batches (BR-PROD-EVENT-002 — selecting a
 * batch does not filter this list): live (`IN_PROGRESS`) cards first with a
 * shared 1-second timer driving every counter, then terminated (`DONE`)
 * cards with their fixed duration, stop reason, weight and observations.
 * Each card's product/code/batch come from the EVENT'S OWN position
 * (`event.productionOrderPosition`), since cards span multiple batches.
 */
@Component({
  selector: 'production-planning-event-list',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({ lucideClipboardList, lucideCircleCheck, lucideTrash2 }),
  ],
  imports: [
    DatePipe,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    GramsToKgPipe,
    SecondsToHmsPipe,
    StatusBadge,
  ],
  host: { class: 'block h-full overflow-y-auto' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      class="flex flex-col gap-3 p-3 md:gap-4 md:p-4"
    >
      @if (sortedEvents().length > 0) {
        @for (event of sortedEvents(); track event.id) {
          @if (event.status === 'IN_PROGRESS') {
            <!-- Live event card -->
            <div
              class="border-primary/40 bg-card flex flex-col gap-3 rounded-xl border-2 p-4 shadow-sm md:p-5"
            >
              <div class="flex items-start justify-between gap-2 border-b pb-2">
                <div class="flex min-w-0 flex-col">
                  <span class="text-base font-bold md:text-lg">
                    {{ event.process?.name }}
                    @if (eventPositionContext(event); as context) {
                      <span class="text-muted-foreground text-sm font-normal md:text-base">
                        {{ context }}
                      </span>
                    }
                  </span>
                  @if (event.room) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Room') }}: {{ event.room.name }}
                    </span>
                  }
                  @if (event.equipment) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Equipment') }}: {{ event.equipment.name }}
                    </span>
                  }
                  @if (event.productionOrderPosition?.batch; as lot) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Batch') }}: {{ lot }}
                    </span>
                  }
                </div>
                <div class="flex flex-col items-end gap-1">
                  <au-status-badge
                    [status]="event.status"
                    [colors]="statusColors"
                    prefix="production-planning.production-order-position-event.Status"
                  />
                  <span class="text-primary font-mono text-xl font-bold tabular-nums md:text-2xl">
                    {{ counterDisplay()[event.id] || '00:00:00' }}
                  </span>
                </div>
              </div>
              <div class="flex gap-2">
                <button
                  class="h-12 flex-1 text-base md:h-14 md:text-lg"
                  hlmBtn
                  (click)="finishRequested.emit(event)"
                >
                  <ng-icon
                    name="lucideCircleCheck"
                    class="mr-2"
                  />
                  {{ t('production-planning.dashboard.Finish') }}
                </button>
                <button
                  class="h-12 px-4 text-base md:h-14 md:px-6 md:text-lg"
                  hlmBtn
                  variant="destructive"
                  (click)="deleteRequested.emit(event)"
                >
                  <ng-icon
                    name="lucideTrash2"
                    class="mr-2"
                  />
                  {{ t('Delete') }}
                </button>
              </div>
            </div>
          } @else {
            <!-- Terminated event card -->
            <div class="bg-muted/40 flex flex-col gap-2 rounded-xl border p-4 md:p-5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex min-w-0 flex-col">
                  <span class="text-muted-foreground text-base font-medium md:text-lg">
                    {{ event.process?.name }}
                    @if (eventPositionContext(event); as context) {
                      <span class="text-muted-foreground text-sm font-normal md:text-base">
                        {{ context }}
                      </span>
                    }
                  </span>
                  @if (event.room) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Room') }}: {{ event.room.name }}
                    </span>
                  }
                  @if (event.equipment) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Equipment') }}: {{ event.equipment.name }}
                    </span>
                  }
                  @if (event.productionOrderPosition?.batch; as lot) {
                    <span class="text-muted-foreground text-xs md:text-sm">
                      {{ t('production-planning.dashboard.Batch') }}: {{ lot }}
                    </span>
                  }
                </div>
                <div class="flex flex-col items-end gap-1">
                  <au-status-badge
                    [status]="event.status"
                    [colors]="statusColors"
                    prefix="production-planning.production-order-position-event.Status"
                  />
                  <span class="text-muted-foreground font-mono text-base tabular-nums md:text-lg">
                    {{ event.totalDuration | secondsToHms }}
                  </span>
                </div>
              </div>
              <div class="text-muted-foreground flex flex-col items-start gap-1 text-sm">
                <div class="flex flex-wrap gap-x-4 gap-y-1">
                  @if (event.totalWeight) {
                    <span>
                      {{ t('production-planning.dashboard.Weight') }}:
                      {{ event.totalWeight | gramsToKg }} kg
                    </span>
                  }
                  @if (event.endAt) {
                    <span>
                      {{ t('production-planning.dashboard.End') }}:
                      {{ event.endAt | date: 'dd/MM/yyyy HH:mm' }}
                    </span>
                  }
                </div>
                @if (event.typeStop) {
                  <au-status-badge
                    [status]="event.typeStop"
                    [colors]="typeStopColors"
                    prefix="production-planning.production-order-position-event.TypeStop"
                  />
                }
              </div>
              @if (event.observations) {
                <p class="text-muted-foreground text-sm italic">"{{ event.observations }}"</p>
              }
            </div>
          }
        }
      } @else {
        <div class="flex flex-col items-center justify-center py-16">
          <ng-icon
            name="lucideClipboardList"
            class="text-muted-foreground/40 text-6xl"
          />
          <p class="text-muted-foreground mt-4 text-xl font-semibold">
            {{ t('production-planning.dashboard.NoEvents') }}
          </p>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('production-planning.dashboard.NoEventsHint') }}
          </p>
        </div>
      }
    </div>
  `,
})
export class EventListComponent implements OnDestroy {
  readonly events = input<DashboardPositionEvent[]>([]);
  readonly finishRequested = output<DashboardPositionEvent>();
  readonly deleteRequested = output<DashboardPositionEvent>();

  protected readonly statusColors = PRODUCTION_EVENT_STATUS_COLORS;
  protected readonly typeStopColors = PRODUCTION_EVENT_TYPE_STOP_COLORS;

  protected readonly sortedEvents = computed(() => sortDashboardEvents(this.events()));

  // product name + position code appended to the process name in every card title, e.g. " · SILISOL HD · 2026/0003/1"
  protected eventPositionContext(event: DashboardPositionEvent): string {
    return formatEventPositionContext(event.productionOrderPosition);
  }

  /** Map eventId -> HH:MM:SS, refreshed by ONE shared interval for all live events. */
  protected readonly counterDisplay = signal<Record<string, string>>({});

  private timerInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const events = this.events();
      this.clearTimer();

      const hasLiveEvents = events.some((e) => e.status === 'IN_PROGRESS' && e.startAt);
      if (!hasLiveEvents) {
        this.counterDisplay.set({});
        return;
      }

      const tick = (): void => {
        const seconds = computeLiveCounters(events, Date.now());
        const display: Record<string, string> = {};
        for (const [id, value] of Object.entries(seconds)) {
          display[id] = formatSecondsAsHms(value);
        }
        this.counterDisplay.set(display);
      };

      tick(); // immediate first paint, then once per second
      this.timerInterval = setInterval(tick, 1000);
    });
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
