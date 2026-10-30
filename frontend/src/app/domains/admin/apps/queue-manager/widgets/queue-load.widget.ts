/**
 * "Carga de las colas" widget: gauge for the worst queue plus one bar per queue (design D8).
 * Renders only: occupancy, state, pending and time to drain come computed from the backend.
 */
import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  Injector,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { RefreshableWidget } from '@aurora';
import { AuroraChart } from '@aurora/components/chart';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { Apollo } from 'apollo-angular';
import { GaugeChart } from 'echarts/charts';
import type { EChartsCoreOption } from 'echarts/core';
import { use } from 'echarts/core';
import { interval, type Subscription } from 'rxjs';
import {
  formatPercent,
  formatTimeToDrain,
  QUEUE_LIST_VISIBLE_HEIGHT_PX,
  queueListHeightPx,
  stateDotClass,
} from './queue-load.derive';
import { getQueueLoadQuery } from './queue-load.graphql';
import { buildQueueLoadBarsOptions, buildQueueLoadGaugeOptions } from './queue-load.options';
import {
  QUEUE_LOAD_STATE_LABEL_KEY,
  type QueueLoadOverview,
  type QueueLoadState,
  type QueueLoadStateLabels,
} from './queue-load.types';

// `AuroraChart` registers only bar/line/pie/scatter; the registry is global.
use([GaugeChart]);

/** Same cadence as the backend sweep: a faster refetch would only repeat the last snapshot. */
const REFRESH_INTERVAL_MS = 5 * 60_000;

type QueueLoadWidgetState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'data'; overview: QueueLoadOverview };

@Component({
  selector: 'au-queue-load-widget',
  imports: [AuroraChart, HlmBadge, HlmSeparatorImports, HlmSkeleton, TranslocoDirective],
  providers: [provideTranslocoScope('queue-manager')],
  host: { class: 'block h-full overflow-auto' },
  template: `
    <ng-container *transloco="let t; scope: 'queue-manager'">
      @switch (state().kind) {
        @case ('loading') {
          <hlm-skeleton class="h-full min-h-40 w-full" />
        }
        @case ('error') {
          <div
            data-testid="error-state"
            role="alert"
            class="text-destructive flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true">⚠</span>
            <span>{{ t('queue-manager.load.Error') }}</span>
          </div>
        }
        @case ('data') {
          @for (data of loaded(); track data) {
            <div class="flex flex-col gap-3">
              @if (data.worst; as worst) {
                <div class="flex items-center gap-4">
                  <div class="relative size-44 shrink-0">
                    <aurora-chart
                      class="block size-full"
                      [options]="gaugeOptions(data)"
                    />
                    <span
                      data-testid="gauge-percent"
                      class="text-foreground absolute inset-0 flex items-center justify-center text-3xl font-semibold"
                    >
                      {{ gaugePercent(worst.occupancy) }}
                    </span>
                  </div>
                  <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-sm">
                    <dt class="text-muted-foreground">{{ t('queue-manager.load.worst.Queue') }}</dt>
                    <dd class="font-medium">{{ worst.queueName }}</dd>
                    @if (worst.state) {
                      <dt class="text-muted-foreground">
                        {{ t('queue-manager.load.worst.State') }}
                      </dt>
                      <dd>
                        <span
                          data-testid="state-tag"
                          hlmBadge
                          variant="outline"
                          class="gap-1.5"
                        >
                          <span
                            data-testid="state-dot"
                            aria-hidden="true"
                            class="size-2 rounded-full"
                            [class]="stateDotClass(worst.state)"
                          ></span>
                          {{ t(stateKey(worst.state)) }}
                        </span>
                      </dd>
                    }
                    <dt class="text-muted-foreground">
                      {{ t('queue-manager.load.worst.Pending') }}
                    </dt>
                    <dd class="font-medium">{{ worst.pending }}</dd>
                    <dt class="text-muted-foreground">
                      {{ t('queue-manager.load.worst.TimeToDrain') }}
                    </dt>
                    <dd class="font-medium">{{ timeToDrain(worst.timeToDrainMs) }}</dd>
                  </dl>
                </div>
              }
              <hlm-separator />
              <div
                data-testid="queue-list"
                class="overflow-y-auto"
                [style.max-height.px]="listVisibleHeight"
              >
                <aurora-chart
                  data-testid="queue-bars"
                  class="block w-full"
                  [style.height.px]="listHeight(data)"
                  [options]="barsOptions(data, t)"
                />
              </div>
            </div>
          }
        }
      }
    </ng-container>
  `,
})
export class QueueLoadWidgetComponent implements OnInit, RefreshableWidget {
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private request: Subscription | null = null;

  private readonly _state = signal<QueueLoadWidgetState>({ kind: 'loading' });
  protected readonly state = this._state.asReadonly();
  /**
   * `AuroraChart` reads `options` only when it initializes. Tracking the overview object makes
   * each load build fresh charts even when the loading state was never rendered in between.
   */
  protected readonly loaded = computed(() => {
    const state = this._state();
    return state.kind === 'data' ? [state.overview] : [];
  });

  protected gaugeOptions(overview: QueueLoadOverview): EChartsCoreOption {
    return buildQueueLoadGaugeOptions(overview.worst);
  }

  ngOnInit(): void {
    this.load();
    interval(REFRESH_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.document.hidden) {
          this.load();
        }
      });
  }

  refresh(): void {
    this.load();
  }

  protected stateKey(state: QueueLoadState): string {
    return QUEUE_LOAD_STATE_LABEL_KEY[state];
  }

  protected readonly stateDotClass = stateDotClass;

  protected readonly listVisibleHeight = QUEUE_LIST_VISIBLE_HEIGHT_PX;

  protected listHeight(overview: QueueLoadOverview): number {
    return queueListHeightPx(overview.queues.length);
  }

  protected gaugePercent(occupancy: number | null): string {
    return formatPercent(occupancy);
  }

  protected timeToDrain(timeToDrainMs: number | null): string {
    return formatTimeToDrain(timeToDrainMs);
  }

  protected barsOptions(
    overview: QueueLoadOverview,
    t: (key: string) => string,
  ): EChartsCoreOption {
    const labels: QueueLoadStateLabels = {
      RELAXED: t(QUEUE_LOAD_STATE_LABEL_KEY.RELAXED),
      BUSY: t(QUEUE_LOAD_STATE_LABEL_KEY.BUSY),
      SATURATED: t(QUEUE_LOAD_STATE_LABEL_KEY.SATURATED),
      NO_WORKERS: t(QUEUE_LOAD_STATE_LABEL_KEY.NO_WORKERS),
    };
    return buildQueueLoadBarsOptions(overview.queues, labels);
  }

  private load(): void {
    this.request?.unsubscribe();
    this._state.set({ kind: 'loading' });
    this.request = runInInjectionContext(this.injector, () =>
      this.apollo.query<{ overview: QueueLoadOverview }>({
        query: getQueueLoadQuery,
        fetchPolicy: 'network-only',
      }),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this._state.set(data ? { kind: 'data', overview: data.overview } : { kind: 'error' });
        },
        error: () => this._state.set({ kind: 'error' }),
      });
  }
}
