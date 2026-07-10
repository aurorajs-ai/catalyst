/**
 * Dumb presentational wrapper for the V4 price chart (design.md TC5, tasks.md 2.1): the price line
 * plus the study/decision scatter "markpoints". No data-access — inputs are already the parsed
 * series/markers; `buildEvolutionOption` (pure, tested) does the ECharts mapping.
 *
 * `AuroraChart` is imported from its SUB-barrel (`@aurora/components/chart`), never the root
 * `@aurora` barrel (which deliberately excludes it — ~186 KB of echarts, lazy routes only). This
 * component only ever renders from the lazy-loaded `evolution.page.ts`.
 *
 * Theme re-render: mirrors `monotonicity-chart.component.ts` exactly — `<aurora-chart>` re-themes
 * ITS OWN keys (textStyle/legend/axes/the 5-slot `--chart-*` palette) on a dark-mode/palette toggle,
 * but does NOT reach into our per-point `itemStyle.color` values baked into `series[*].data[]`. This
 * component runs its OWN (lighter) `MutationObserver` to re-read the semantic tokens and rebuild the
 * option whenever `<html>`/`<body>`'s `class` changes.
 */
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { AuroraChart } from '@src/src/@aurora/components/chart';
import type { DecisionMarker, StudyMarker } from '../../data-access/evolution-markers.derive';
import {
  buildEvolutionOption,
  type EvolutionChartLabels,
  type EvolutionChartTheme,
  type EvolutionPricePoint,
} from './price-evolution-chart.options';

/** Debounce delay for theme-change recomputation, mirroring `AuroraChart`'s own debounce. */
const REINIT_DEBOUNCE_MS = 50;

/** Tailwind v4 default palette hex fallbacks — used only if the CSS custom property is empty (e.g.
 * an environment without real CSS, mirroring `AuroraChart`'s/`MonotonicityChart`'s fallback strategy). */
const FALLBACK_DESTRUCTIVE = '#dc2626'; // Tailwind red-600
const FALLBACK_MUTED_FOREGROUND = '#71717a'; // Tailwind zinc-500
const FALLBACK_SUCCESS = '#16a34a'; // Tailwind green-600
const FALLBACK_FOREGROUND = '#18181b'; // Tailwind zinc-900 (matches AuroraChart's own foreground fallback)
const FALLBACK_LINE = '#2563eb'; // Tailwind blue-600 (fallback only — real value always comes from --chart-2)

export const DEFAULT_EVOLUTION_CHART_LABELS: EvolutionChartLabels = {
  priceSeriesName: 'Cotización',
  studySeriesName: 'Estudios',
  decisionSeriesName: 'Decisiones',
};

@Component({
  selector: 'au-price-evolution-chart',
  imports: [AuroraChart],
  host: { class: 'block' },
  template: `
    <aurora-chart
      class="block h-80"
      [options]="option()"
    />
  `,
})
export class PriceEvolutionChart {
  readonly priceSeries = input.required<EvolutionPricePoint[]>();
  readonly studyPoints = input.required<StudyMarker[]>();
  readonly decisionPoints = input.required<DecisionMarker[]>();
  readonly labels = input<EvolutionChartLabels>(DEFAULT_EVOLUTION_CHART_LABELS);

  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _document = inject(DOCUMENT);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _theme = signal<EvolutionChartTheme>({
    destructive: FALLBACK_DESTRUCTIVE,
    muted: FALLBACK_MUTED_FOREGROUND,
    success: FALLBACK_SUCCESS,
    foreground: FALLBACK_FOREGROUND,
    line: FALLBACK_LINE,
  });

  protected readonly option = computed(() =>
    buildEvolutionOption(
      this.priceSeries(),
      this.studyPoints(),
      this.decisionPoints(),
      this._theme(),
      this.labels(),
    ),
  );

  private _themeObserver: MutationObserver | null = null;
  private _reinitTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    afterNextRender(() => {
      this._readTheme();
      this._initThemeObserver();
    });

    this._destroyRef.onDestroy(() => {
      if (this._reinitTimer !== null) clearTimeout(this._reinitTimer);
      this._themeObserver?.disconnect();
    });
  }

  private _readTheme(): void {
    const style = getComputedStyle(this._el.nativeElement);
    const destructive = style.getPropertyValue('--destructive').trim();
    const mutedForeground = style.getPropertyValue('--muted-foreground').trim();
    const success = style.getPropertyValue('--success').trim();
    const foreground = style.getPropertyValue('--foreground').trim();
    const line = style.getPropertyValue('--chart-2').trim();

    this._theme.set({
      destructive: destructive || FALLBACK_DESTRUCTIVE,
      muted: mutedForeground || FALLBACK_MUTED_FOREGROUND,
      success: success || FALLBACK_SUCCESS,
      foreground: foreground || FALLBACK_FOREGROUND,
      line: line || FALLBACK_LINE,
    });
  }

  private _initThemeObserver(): void {
    const doc = this._document;
    const observerOptions: MutationObserverInit = { attributes: true, attributeFilter: ['class'] };

    this._themeObserver = new MutationObserver(() => {
      if (this._reinitTimer !== null) clearTimeout(this._reinitTimer);
      this._reinitTimer = setTimeout(() => {
        this._reinitTimer = null;
        this._readTheme();
      }, REINIT_DEBOUNCE_MS);
    });

    this._themeObserver.observe(doc.documentElement, observerOptions);
    this._themeObserver.observe(doc.body, observerOptions);
  }
}
