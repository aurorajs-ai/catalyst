import type { Type } from '@angular/core';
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
import type { AuroraWidgetDef, AuroraWidgetLink, AuroraWidgetSpan } from '../aurora-widget-def';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetCategory } from '../widget-category';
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
      if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
      if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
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
    } @else {
      <div class="space-y-1">
        <div class="text-3xl font-bold tabular-nums">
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
      this._state.set(runWidgetDataSource(this.source()));

      const deltaSource = this.delta();
      if (deltaSource !== null) {
        this._deltaState.set(runWidgetDataSource(deltaSource));
      }

      const sparklineSource = this.sparkline();
      if (sparklineSource !== null) {
        this._sparklineState.set(runWidgetDataSource(sparklineSource));
      }
    });
  }
}

// ─── StatWidgetConfig ─────────────────────────────────────────────────────────

interface StatWidgetConfig {
  source: WidgetDataSource<number>;
  format?: StatFormat;
  delta?: WidgetDataSource<number>;
  sparkline?: WidgetDataSource<number[]>;
  label?: string;
}

// ─── defineStatWidget ─────────────────────────────────────────────────────────

/** Default span for stat widgets: compact 2×2 tile. */
const STAT_DEFAULT_SPAN: AuroraWidgetSpan = {
  minCols: 2,
  maxCols: 4,
  minRows: 2,
  maxRows: 3,
  defaultCols: 2,
  defaultRows: 2,
};

export interface DefineStatWidgetConfig extends StatWidgetConfig {
  id: string;
  translation: string;
  iconUrl: string;
  description?: string;
  permission?: string | string[];
  category?: WidgetCategory;
  span?: AuroraWidgetSpan;
  link?: AuroraWidgetLink;
}

/**
 * Factory that converts a typed `DefineStatWidgetConfig` into an
 * `AuroraWidgetDef` ready for widget registry registration.
 *
 * The archetype config fields (`source`, `format`, `delta`, `sparkline`,
 * `label`) are placed in `inputs` so the dashboard tile can forward them
 * to `StatWidgetComponent` via `[ngComponentOutletInputs]`.
 */
export function defineStatWidget(config: DefineStatWidgetConfig): AuroraWidgetDef {
  const { id, translation, iconUrl, description, permission, category, span, link } = config;
  const { source, format = 'number', delta, sparkline, label } = config;

  return {
    id,
    translation,
    iconUrl,
    description,
    permission,
    category,
    link,
    span: span ?? STAT_DEFAULT_SPAN,
    inputs: {
      source,
      format,
      ...(delta !== undefined && { delta }),
      ...(sparkline !== undefined && { sparkline }),
      ...(label !== undefined && { label }),
    },
    component: (): Promise<Type<unknown>> => Promise.resolve(StatWidgetComponent as Type<unknown>),
  };
}
