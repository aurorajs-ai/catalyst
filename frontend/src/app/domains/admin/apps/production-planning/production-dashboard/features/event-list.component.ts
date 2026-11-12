import { DatePipe, NgTemplateOutlet } from '@angular/common';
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
    NgTemplateOutlet,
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
      <!-- Which batch and where: the list mixes the events of every live batch of the operator -->
      <ng-template
        #positionContext
        let-event
      >
        <div class="flex min-w-0 flex-col gap-1">
          @if (event.productionOrderPosition?.productionOrderHeader?.product?.name; as product) {
            <span class="text-base leading-tight font-medium">{{ product }}</span>
          }
          @if (event.productionOrderPosition; as position) {
            <span class="text-muted-foreground text-sm tabular-nums">
              {{ position.code }}
              @if (position.batch) {
                · {{ t('production-planning.dashboard.Batch') }} {{ position.batch }}
              }
            </span>
          }
          @if (event.room || event.equipment) {
            <span class="text-muted-foreground text-sm">
              @if (event.room) {
                {{ t('production-planning.dashboard.Room') }} {{ event.room.name }}
              }
              @if (event.room && event.equipment) {
                ·
              }
              @if (event.equipment) {
                {{ t('production-planning.dashboard.Equipment') }} {{ event.equipment.name }}
              }
            </span>
          }
        </div>
      </ng-template>

      @if (sortedEvents().length > 0) {
        @for (event of sortedEvents(); track event.id) {
          @if (event.status === 'IN_PROGRESS') {
            <!-- Live event card: what + status, which batch, then the counter and the actions -->
            <div
              class="border-primary/40 bg-card flex flex-col gap-3 rounded-xl border-2 p-4 shadow-sm md:p-5"
            >
              <div class="flex items-start justify-between gap-3">
                <span class="min-w-0 text-lg leading-tight font-semibold">
                  {{ event.process?.name }}
                </span>
                <au-status-badge
                  class="shrink-0"
                  [status]="event.status"
                  [colors]="statusColors"
                  prefix="production-planning.production-order-position-event.Status"
                />
              </div>
              <ng-container *ngTemplateOutlet="positionContext; context: { $implicit: event }" />
              <div class="flex flex-col gap-3 border-t pt-3">
                <span class="text-primary text-center font-mono text-3xl font-bold tabular-nums">
                  {{ counterDisplay()[event.id] || '00:00:00' }}
                </span>
                <div class="flex gap-2">
                  <button
                    class="h-14 flex-1 text-lg"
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
                    class="h-14 px-4 text-lg md:px-6"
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
            </div>
          } @else {
            <!-- Terminated event card: the status is always DONE, so the chip shows how it stopped -->
            <div class="bg-muted/40 flex flex-col gap-3 rounded-xl border p-4 md:p-5">
              <div class="flex items-start justify-between gap-3">
                <span class="min-w-0 text-lg leading-tight font-semibold">
                  {{ event.process?.name }}
                </span>
                @if (event.typeStop) {
                  <au-status-badge
                    class="shrink-0"
                    [status]="event.typeStop"
                    [colors]="typeStopColors"
                    prefix="production-planning.production-order-position-event.TypeStop"
                  />
                }
              </div>
              <ng-container *ngTemplateOutlet="positionContext; context: { $implicit: event }" />
              <dl class="grid grid-cols-3 gap-2 border-t pt-3">
                <div class="flex flex-col gap-0.5">
                  <dt class="text-muted-foreground text-xs tracking-wide uppercase">
                    {{ t('production-planning.dashboard.Duration') }}
                  </dt>
                  <dd class="text-base font-medium tabular-nums">
                    {{ event.totalDuration | secondsToHms }}
                  </dd>
                </div>
                <div class="flex flex-col gap-0.5">
                  <dt class="text-muted-foreground text-xs tracking-wide uppercase">
                    {{ t('production-planning.dashboard.Weight') }}
                  </dt>
                  <dd class="text-base font-medium tabular-nums">
                    @if (event.totalWeight) {
                      {{ event.totalWeight | gramsToKg }} kg
                    } @else {
                      —
                    }
                  </dd>
                </div>
                <div class="flex flex-col gap-0.5">
                  <dt class="text-muted-foreground text-xs tracking-wide uppercase">
                    {{ t('production-planning.dashboard.End') }}
                  </dt>
                  <dd class="text-base font-medium tabular-nums">
                    @if (event.endAt) {
                      {{ event.endAt | date: 'dd/MM HH:mm' }}
                    } @else {
                      —
                    }
                  </dd>
                </div>
              </dl>
              @if (event.observations) {
                <p class="text-muted-foreground border-t pt-3 text-sm italic">
                  "{{ event.observations }}"
                </p>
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
