import {
  afterNextRender,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
} from '@angular/core';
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

// ─── Constants ────────────────────────────────────────────────────────────────

/** Debounce delay (ms) for reinit calls triggered by MutationObserver. */
const REINIT_DEBOUNCE_MS = 50;

// ─── Types ────────────────────────────────────────────────────────────────────

/** CSS custom properties read from the host element at init/reinit time. */
interface ChartThemeColors {
  foreground: string;
  mutedForeground: string;
  primary: string;
  border: string;
  chartPalette: string[];
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Thin Angular facade over `echarts/core`. Owns the full lifecycle:
 * init in `afterNextRender`, dispose on destroy, ResizeObserver for
 * responsive resizing (first synchronous fire is skipped), and CSS custom
 * property theming so charts follow the active Spartan/Tailwind theme.
 *
 * Theme re-render: a MutationObserver watches the `class` attribute of `<html>`
 * and `<body>`. Any class change (palette swap OR dark-mode toggle) triggers a
 * debounced `reinit()` so the chart re-reads the active CSS tokens.
 * This is self-contained — no import from `@app` (HR-PORTS-001).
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
  private readonly _document = inject(DOCUMENT);
  private _chart: EChartsType | null = null;
  private _observer: ResizeObserver | null = null;
  private _themeObserver: MutationObserver | null = null;
  private _reinitTimer: ReturnType<typeof setTimeout> | null = null;

  // ─── Lifecycle ────────────────────────────────────────────────────────────

  constructor() {
    afterNextRender(() => {
      this._initChart();
      this._initThemeObserver();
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
    this._initThemeObserver();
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

  /**
   * Sets up a MutationObserver on `<html>` and `<body>` to detect class
   * attribute changes (palette swaps and dark-mode toggles). Fires a debounced
   * `reinit()` so rapid class mutations coalesce into a single re-render.
   *
   * Self-contained: reads the DOM directly, no `@app` import (HR-PORTS-001).
   */
  private _initThemeObserver(): void {
    const doc = this._document;
    const observerOptions: MutationObserverInit = {
      attributes: true,
      attributeFilter: ['class'],
    };

    this._themeObserver = new MutationObserver(() => {
      if (this._reinitTimer !== null) {
        clearTimeout(this._reinitTimer);
      }
      this._reinitTimer = setTimeout(() => {
        this._reinitTimer = null;
        this.reinit();
      }, REINIT_DEBOUNCE_MS);
    });

    this._themeObserver.observe(doc.documentElement, observerOptions);
    this._themeObserver.observe(doc.body, observerOptions);
  }

  private _teardown(): void {
    // Cancel any pending debounced reinit.
    if (this._reinitTimer !== null) {
      clearTimeout(this._reinitTimer);
      this._reinitTimer = null;
    }

    this._themeObserver?.disconnect();
    this._themeObserver = null;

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
   *
   * NOTE: `--chart-1..5` are raw custom properties in `.theme-neutral` — they are
   * NOT mapped into the Tailwind `@theme` / `--color-*` namespace, so they must
   * be read directly (not as `--color-chart-N`).
   */
  private _readThemeColors(host: HTMLElement): ChartThemeColors {
    const style = getComputedStyle(host);

    // Rasterize all colors through a 1×1 canvas so zrender always receives rgb().
    // zrender cannot parse oklch() when deriving emphasis/hover colors — it produces
    // a transparent fill, making pie sectors vanish on hover. Canvas rasterization
    // is the only reliable runtime conversion (getComputedStyle preserves oklch as-is).
    const canvas = this._document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');

    const resolve = (color: string): string => {
      if (!color || ctx === null) return color;
      // Reset to a sentinel first: assigning an INVALID color string is a silent
      // no-op on the canvas, so without this an invalid token would reuse the
      // previous color (a duplicate palette slot) instead of a visibly-wrong black.
      ctx.fillStyle = '#000000';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    };

    const foreground = resolve(style.getPropertyValue('--color-foreground').trim() || '#18181b');
    const mutedForeground = resolve(
      style.getPropertyValue('--color-muted-foreground').trim() || '#71717a',
    );
    const primary = resolve(style.getPropertyValue('--color-primary').trim() || '#18181b');
    const border = resolve(style.getPropertyValue('--color-border').trim() || '#e4e4e7');

    // Fallback palette mirrors the old 3-slot grayscale so environments without real
    // CSS (test runners, SSR cold boot) continue to render something readable.
    const chart1 = resolve(style.getPropertyValue('--chart-1').trim());
    const chart2 = resolve(style.getPropertyValue('--chart-2').trim());
    const chart3 = resolve(style.getPropertyValue('--chart-3').trim());
    const chart4 = resolve(style.getPropertyValue('--chart-4').trim());
    const chart5 = resolve(style.getPropertyValue('--chart-5').trim());

    const chartPalette =
      chart1 && chart2 && chart3 && chart4 && chart5
        ? [chart1, chart2, chart3, chart4, chart5]
        : [primary, mutedForeground, border];

    return { foreground, mutedForeground, primary, border, chartPalette };
  }

  /**
   * Merge theme colors into the echarts option object.
   *
   * Fields applied (all shallow-merged so the consumer can override any key):
   *   - `color`                     ← chartPalette      (5-slot series palette from --chart-1..5)
   *   - `textStyle.color`           ← foreground        (labels, titles)
   *   - `legend.textStyle.color`    ← mutedForeground   (legend item labels)
   *   - `xAxis.axisLabel.color`     ← mutedForeground   (x-axis tick labels; ONLY when opts has xAxis)
   *   - `xAxis.axisLine.lineStyle.color` ← border       (x-axis line; ONLY when opts has xAxis)
   *   - `yAxis.axisLabel.color`     ← mutedForeground   (y-axis tick labels; ONLY when opts has yAxis)
   *   - `yAxis.axisLine.lineStyle.color` ← border       (y-axis line; ONLY when opts has yAxis)
   *
   * Axis theming is gated: theme axis styles are only emitted when the consumer's opts
   * already declares the corresponding axis key. A pie/donut chart declares no xAxis/yAxis,
   * so no phantom axes are injected. Consumer values always win: the consumer's axis config
   * is merged ON TOP of the theme defaults (consumer wins on conflicting keys).
   */
  private _applyTheme(opts: EChartsCoreOption, theme: ChartThemeColors): EChartsCoreOption {
    const optsRecord = opts as Record<string, unknown>;

    // Gate axis theming to cartesian charts only — no phantom axes for pie/donut.
    // `axisLabel` is DEEP-merged (theme color first, then the consumer's axisLabel keys):
    // a consumer that sets axisLabel.rotate/interval must not lose the themed color, which a
    // shallow spread of the whole xAxis would clobber (leaving labels invisible in dark mode).
    const themeAxis = (axis: unknown): Record<string, unknown> => {
      const consumer = (axis as Record<string, unknown>) ?? {};
      return {
        axisLine: { lineStyle: { color: theme.border } },
        ...consumer,
        axisLabel: {
          color: theme.mutedForeground,
          ...((consumer['axisLabel'] as Record<string, unknown>) ?? {}),
        },
      };
    };

    const themedXAxis =
      optsRecord['xAxis'] !== undefined ? themeAxis(optsRecord['xAxis']) : undefined;
    const themedYAxis =
      optsRecord['yAxis'] !== undefined ? themeAxis(optsRecord['yAxis']) : undefined;

    const themed: Record<string, unknown> = {
      color: theme.chartPalette,
      textStyle: {
        color: theme.foreground,
      },
      legend: {
        textStyle: {
          color: theme.mutedForeground,
        },
      },
      ...opts,
    };

    // Inject merged axis objects only when the consumer declared them.
    if (themedXAxis !== undefined) {
      themed['xAxis'] = themedXAxis;
    }
    if (themedYAxis !== undefined) {
      themed['yAxis'] = themedYAxis;
    }

    return themed as EChartsCoreOption;
  }
}

export const AuroraChartImports = [AuroraChart] as const;
