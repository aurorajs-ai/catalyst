import {
  Component,
  computed,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';

// ─── Stat format ─────────────────────────────────────────────────────────────

export const STAT_FORMAT = {
  NUMBER: 'number',
  COMPACT: 'compact',
  CURRENCY: 'currency',
  PERCENT: 'percent',
} as const;

export type StatFormat = (typeof STAT_FORMAT)[keyof typeof STAT_FORMAT];

// ─── formatStatValue — pure, exported for testing ─────────────────────────────

/**
 * Formats a numeric widget value according to the requested `StatFormat`.
 * Uses `es-ES` locale for number and currency formatting so thousands
 * separators and decimal marks match the project's locale convention.
 */
export function formatStatValue(value: number, format: StatFormat): string {
  switch (format) {
    case 'compact': {
      if (!isFinite(value)) return '—';
      const abs = Math.abs(value);
      const sign = value < 0 ? '-' : '';
      if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
      if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
      return String(value);
    }
    case 'currency':
      return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
    case 'percent':
      return new Intl.NumberFormat('es-ES', {
        style: 'percent',
        maximumFractionDigits: 1,
      }).format(value / 100);
    case 'number':
    default:
      return new Intl.NumberFormat('es-ES').format(value);
  }
}

// ─── StatWidgetComponent ─────────────────────────────────────────────────────

/**
 * Archetype component for headline KPI widgets.
 *
 * Renders a formatted scalar value (the headline), an optional delta
 * indicator, and an optional sparkline mini-trend. Implements
 * `RefreshableWidget` so the tile chrome can offer an on-demand refresh
 * button without knowing the archetype's internals.
 *
 * Inputs mirror the `StatWidgetConfig` fields and are set by the dashboard
 * tile via `[ngComponentOutletInputs]` from `AuroraWidgetDef.inputs`.
 */
@Component({
  selector: 'aurora-stat-widget',
  template: `
    @if (loading()) {
      <div class="animate-pulse space-y-2">
        <div class="bg-muted h-8 w-24 rounded"></div>
        @if (label()) {
          <div class="bg-muted h-4 w-16 rounded"></div>
        }
      </div>
    } @else if (error()) {
      <div
        data-testid="error-state"
        aria-live="polite"
        role="alert"
        class="text-destructive flex items-center gap-2 text-sm"
      >
        <span aria-hidden="true">⚠</span>
        <span>Failed to load widget data.</span>
      </div>
    } @else {
      <!-- -mt-3.5 pulls the headline up under the header: it cancels the tile content box's
           top padding (p-2 = 8px) AND borrows most of the value's line-box leading (the empty
           space above the glyph), so the number sits tight under the title. -mt-4 clipped the
           glyph a hair at the top; going much further (≈-24px) overlaps the title text. -->
      <div class="-mt-3.5 space-y-1 pl-1">
        <div class="text-5xl font-bold tabular-nums">
          {{ formattedValue() }}
        </div>

        @if (label()) {
          <div class="text-muted-foreground text-sm">{{ label() }}</div>
        }

        @if (delta() && deltaValue() !== null) {
          <div
            data-testid="delta"
            class="text-sm"
          >
            {{ deltaValue() }}
          </div>
        }

        @if (sparkline() && sparklineValue() !== null) {
          <div
            data-testid="sparkline"
            class="flex h-8 items-end gap-px"
          >
            @for (point of sparklineValue()!; track $index) {
              <span
                class="bg-primary w-1"
                [style.height.%]="sparklineBarHeight(point)"
              ></span>
            }
          </div>
        }
      </div>
    }
  `,
})
export class StatWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Inputs ──────────────────────────────────────────────────────────────

  readonly source = input.required<WidgetDataSource<number>>();
  readonly format = input<StatFormat>('number');
  readonly delta = input<WidgetDataSource<number> | null>(null);
  readonly sparkline = input<WidgetDataSource<number[]> | null>(null);
  readonly label = input<string | null>(null);

  // ─── Private ─────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);

  private readonly _state = signal<WidgetDataSourceState<number> | null>(null);
  private readonly _deltaState = signal<WidgetDataSourceState<number> | null>(null);
  private readonly _sparklineState = signal<WidgetDataSourceState<number[]> | null>(null);

  // ─── Derived signals ─────────────────────────────────────────────────────

  readonly loading = computed(() => this._state()?.loading() ?? true);
  readonly value = computed(() => this._state()?.value() ?? null);
  readonly error = computed(() => this._state()?.error() ?? null);

  readonly deltaValue = computed(() => this._deltaState()?.value() ?? null);
  readonly sparklineValue = computed(() => this._sparklineState()?.value() ?? null);

  readonly formattedValue = computed(() => {
    const v = this.value();
    return v !== null ? formatStatValue(v, this.format()) : '—';
  });

  /** Normalizes sparkline points to bar heights (0–100 %) for the mini bar chart. */
  readonly sparklineBarHeight = (point: number): number => {
    const points = this.sparklineValue();
    if (!points || points.length === 0) return 0;
    const max = Math.max(...points);
    return max === 0 ? 0 : Math.round((point / max) * 100);
  };

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
  }

  // ─── RefreshableWidget ───────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Private ─────────────────────────────────────────────────────────────

  private _run(): void {
    runInInjectionContext(this._injector, () => {
      this._state()?.unsubscribe();
      this._state.set(runWidgetDataSource(this.source()));

      const deltaSource = this.delta();
      if (deltaSource !== null) {
        this._deltaState()?.unsubscribe();
        this._deltaState.set(runWidgetDataSource(deltaSource));
      }

      const sparklineSource = this.sparkline();
      if (sparklineSource !== null) {
        this._sparklineState()?.unsubscribe();
        this._sparklineState.set(runWidgetDataSource(sparklineSource));
      }
    });
  }
}
