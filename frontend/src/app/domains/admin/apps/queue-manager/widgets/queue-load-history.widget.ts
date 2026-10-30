/**
 * "Ocupación por hora" widget: one occupancy line per queue, the 70 % reference line and an
 * in-tile range selector (design D8). The backend decides the resolution of each range (hourly or
 * daily peak); this component only renders what it returns.
 */
import {
  Component,
  computed,
  DestroyRef,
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
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { Apollo } from 'apollo-angular';
import { MarkLineComponent } from 'echarts/components';
import type { EChartsCoreOption } from 'echarts/core';
import { use } from 'echarts/core';
import type { Subscription } from 'rxjs';
import { getQueueLoadHistoryQuery } from './queue-load.graphql';
import { buildQueueLoadHistoryOptions } from './queue-load.options';
import {
  QUEUE_LOAD_HISTORY_RANGE,
  QUEUE_LOAD_RANGE_OPTIONS,
  type QueueLoadHistoryRange,
  type QueueLoadHistorySeries,
} from './queue-load.types';

// `AuroraChart` does not register the markLine component; the registry is global.
use([MarkLineComponent]);

type QueueLoadHistoryState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'data'; options: EChartsCoreOption };

@Component({
  selector: 'au-queue-load-history-widget',
  imports: [AuroraChart, HlmSkeleton, HlmToggleGroupImports, TranslocoDirective],
  providers: [provideTranslocoScope('queue-manager')],
  host: { class: 'flex h-full flex-col gap-2' },
  template: `
    <ng-container *transloco="let t; scope: 'queue-manager'">
      <hlm-toggle-group
        type="single"
        class="self-end"
        [value]="range()"
        variant="outline"
        size="sm"
        (valueChange)="onRangeChange($event)"
      >
        @for (option of rangeOptions; track option.range) {
          <button
            type="button"
            [value]="option.range"
            hlmToggleGroupItem
          >
            {{ t(option.labelKey) }}
          </button>
        }
      </hlm-toggle-group>

      <div class="min-h-0 flex-1">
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
            @for (options of loadedOptions(); track options) {
              <aurora-chart
                class="block h-full min-h-56 w-full"
                [options]="options"
              />
            }
          }
        }
      </div>
    </ng-container>
  `,
})
export class QueueLoadHistoryWidgetComponent implements OnInit, RefreshableWidget {
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private request: Subscription | null = null;

  protected readonly rangeOptions = QUEUE_LOAD_RANGE_OPTIONS;
  protected readonly range = signal<QueueLoadHistoryRange>(QUEUE_LOAD_HISTORY_RANGE.DAY_1);

  private readonly _state = signal<QueueLoadHistoryState>({ kind: 'loading' });
  protected readonly state = this._state.asReadonly();
  /**
   * `AuroraChart` reads `options` only when it initializes. Tracking the options object makes each
   * load build a fresh chart even when the loading state was never rendered in between.
   */
  protected readonly loadedOptions = computed(() => {
    const state = this._state();
    return state.kind === 'data' ? [state.options] : [];
  });

  ngOnInit(): void {
    this.load();
  }

  refresh(): void {
    this.load();
  }

  protected onRangeChange(value: unknown): void {
    const selected = QUEUE_LOAD_RANGE_OPTIONS.find((option) => option.range === value);
    if (selected) {
      this.range.set(selected.range);
      this.load();
    }
  }

  private load(): void {
    const range = this.range();
    this.request?.unsubscribe();
    this._state.set({ kind: 'loading' });
    this.request = runInInjectionContext(this.injector, () =>
      this.apollo.query<{ history: QueueLoadHistorySeries[] }>({
        query: getQueueLoadHistoryQuery,
        variables: { range },
        fetchPolicy: 'network-only',
      }),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          this._state.set(
            data
              ? { kind: 'data', options: buildQueueLoadHistoryOptions(data.history, range) }
              : { kind: 'error' },
          );
        },
        error: () => this._state.set({ kind: 'error' }),
      });
  }
}
