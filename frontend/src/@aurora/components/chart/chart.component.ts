import { Component, DestroyRef, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { BarChart, LineChart, PieChart, ScatterChart } from 'echarts/charts';
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components';
import type { EChartsCoreOption, EChartsType } from 'echarts/core';
import { init, use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

// ─── Register echarts modules (tree-shaken, no umbrella import) ──────────────

use([
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  TitleComponent,
  DataZoomComponent,
]);

// ─── Types ────────────────────────────────────────────────────────────────────

/** CSS custom properties read from the host element at init/reinit time. */
interface ChartThemeColors {
  foreground: string;
  mutedForeground: string;
  primary: string;
  border: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Thin Angular facade over `echarts/core`. Owns the full lifecycle:
 * init in `afterNextRender`, dispose on destroy, ResizeObserver for
 * responsive resizing (first synchronous fire is skipped), and CSS custom
 * property theming so charts follow the active Spartan/Tailwind theme.
 *
 * IMPORTANT: the host element MUST have an explicit height — echarts uses
 * the host dimensions for the canvas. A zero-height host produces a blank
 * chart. Set height via Tailwind (`class="h-64"`) or inline style.
 *
 * @example
 * ```html
 * <aurora-chart class="block h-64" [options]="myBarOptions()" />
 * ```
 */
@Component({
  selector: 'aurora-chart',
  host: {
    class: 'block',
    'aria-hidden': 'true',
  },
  template: '',
})
export class AuroraChart {
  // ─── Inputs ────────────────────────────────────────────────────────────────

  /**
   * ECharts option object. Set after the component initialises; calling
   * `setOption` on an uninitialized chart is a no-op (guarded internally).
   */
  readonly options = input<EChartsCoreOption | null>(null);

  // ─── Private state ────────────────────────────────────────────────────────

  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _destroyRef = inject(DestroyRef);
  private _chart: EChartsType | null = null;
  private _observer: ResizeObserver | null = null;

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  constructor() {
    afterNextRender(() => {
      this._initChart();
    });

    this._destroyRef.onDestroy(() => {
      this._teardown();
    });
  }

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Dispose and re-initialize the chart, re-reading CSS custom properties.
   * Useful when the app theme changes and a fresh color context is needed.
   */
  reinit(): void {
    this._teardown();
    this._initChart();
  }

  // ─── Private: init / teardown ─────────────────────────────────────────────

  private _initChart(): void {
    const host = this._el.nativeElement;
    const theme = this._readThemeColors(host);

    this._chart = init(host, undefined, {
      renderer: 'canvas',
    });

    // Apply initial options if provided.
    const opts = this.options();
    if (opts !== null) {
      this._chart.setOption(this._applyTheme(opts, theme));
    }

    // ResizeObserver: the observer fires once synchronously on `observe()`. We skip THAT first
    // fire only when the host already had a real size at init — that fire is redundant because
    // echarts already sized the canvas from the host in `init()`.
    //
    // BUT when the host is still zero-sized at init (e.g. mounted inside a gridster cell whose
    // pixel size is assigned AFTER `afterNextRender`), echarts initialised on a 0×0 box and the
    // FIRST fire is the first REAL size — skipping it would leave the chart blank forever
    // ("[ECharts] Can't get DOM width or height"). So we only skip when init had a real size.
    let skipNextFire = host.clientWidth > 0 && host.clientHeight > 0;
    this._observer = new ResizeObserver(() => {
      if (skipNextFire) {
        skipNextFire = false;
        return;
      }
      this._chart?.resize();
    });

    this._observer.observe(host);
  }

  private _teardown(): void {
    this._observer?.disconnect();
    this._observer = null;

    if (this._chart !== null) {
      this._chart.dispose();
      this._chart = null;
    }
  }

  // ─── Private: theming ─────────────────────────────────────────────────────

  /**
   * Read Spartan/Tailwind CSS custom properties from the host element's
   * computed style. Falls back to sensible defaults when properties are
   * absent (e.g. in test environments without real CSS).
   */
  private _readThemeColors(host: HTMLElement): ChartThemeColors {
    const style = getComputedStyle(host);

    const foreground = style.getPropertyValue('--color-foreground').trim() || '#18181b';
    const mutedForeground = style.getPropertyValue('--color-muted-foreground').trim() || '#71717a';
    const primary = style.getPropertyValue('--color-primary').trim() || '#18181b';
    const border = style.getPropertyValue('--color-border').trim() || '#e4e4e7';

    return { foreground, mutedForeground, primary, border };
  }

  /**
   * Merge theme colors into the echarts option object.
   *
   * Fields applied (all shallow-merged so the consumer can override any key):
   *   - `textStyle.color`           ← foreground       (labels, titles)
   *   - `legend.textStyle.color`    ← mutedForeground   (legend item labels)
   *   - `xAxis.axisLabel.color`     ← mutedForeground   (x-axis tick labels)
   *   - `xAxis.axisLine.lineStyle.color` ← border       (x-axis line)
   *   - `yAxis.axisLabel.color`     ← mutedForeground   (y-axis tick labels)
   *   - `yAxis.axisLine.lineStyle.color` ← border       (y-axis line)
   *   - `color`                     ← [primary, …]      (series palette; primary is first)
   *
   * Consumer values always win: spreading `opts` last on the outer object allows
   * the consumer to pass their own `legend`, `xAxis`, `yAxis`, or `color` and
   * fully replace the theme default for that key.
   */
  private _applyTheme(opts: EChartsCoreOption, theme: ChartThemeColors): EChartsCoreOption {
    return {
      color: [
        theme.primary,
        // Additional palette slots use mutedForeground/border derivatives so that
        // secondary series remain readable in both light and dark themes.
        theme.mutedForeground,
        theme.border,
      ],
      textStyle: {
        color: theme.foreground,
      },
      legend: {
        textStyle: {
          color: theme.mutedForeground,
        },
      },
      xAxis: {
        axisLabel: { color: theme.mutedForeground },
        axisLine: { lineStyle: { color: theme.border } },
      },
      yAxis: {
        axisLabel: { color: theme.mutedForeground },
        axisLine: { lineStyle: { color: theme.border } },
      },
      ...opts,
    };
  }
}

export const AuroraChartImports = [AuroraChart] as const;
