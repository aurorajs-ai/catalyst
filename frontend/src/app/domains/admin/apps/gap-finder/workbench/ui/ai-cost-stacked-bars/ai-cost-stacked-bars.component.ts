/**
 * Dumb presentational wrapper for the V7 monthly-per-provider stacked bars (design D2/D5): one bar
 * series per provider, `--chart-1..5` colored, months on the X axis. No data-access — inputs are
 * already the `monthlyProviderCosts[]` the query returns; `buildAiCostStackedBarsOption` (pure,
 * tested) does the ECharts mapping.
 *
 * `AuroraChart` is imported from its SUB-barrel (`@aurora/components/chart`), never the root
 * `@aurora` barrel — the root barrel deliberately excludes it (~186 KB of echarts) so it only
 * enters the lazy `ai-costs` route.
 *
 * Theme re-render: `<aurora-chart>` re-applies its OWN theme keys on a dark-mode/palette toggle,
 * but does NOT reach into our per-series `itemStyle.color` values baked into `series[*].data[]` —
 * this component runs its OWN (lighter) `MutationObserver`, mirroring `monotonicity-chart.component.ts`
 * / `price-evolution-chart.component.ts` exactly, to re-read `--chart-1..5` and rebuild the option.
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
import type { AiCostsMonthlyProvider } from '../../data-access/ai-costs.graphql';
import { buildAiCostStackedBarsOption } from './ai-cost-stacked-bars.options';

/** Debounce delay for theme-change recomputation, mirroring `AuroraChart`'s own debounce. */
const REINIT_DEBOUNCE_MS = 50;

/** Tailwind v4 default `--chart-1..5` hex fallbacks (blue ramp, `styles.css`) — used only when the
 * CSS custom properties are empty (e.g. an environment without real CSS). */
const FALLBACK_CHART_RAMP: readonly string[] = ['#93c5fd', '#3b82f6', '#2563eb', '#1d4ed8', '#1e40af'];

@Component({
  selector: 'au-ai-cost-stacked-bars',
  imports: [AuroraChart],
  host: { class: 'block' },
  template: `
    <aurora-chart
      class="block h-72"
      [options]="option()"
    />
  `,
})
export class AiCostStackedBars {
  readonly monthlyProviderCosts = input.required<AiCostsMonthlyProvider[]>();

  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _document = inject(DOCUMENT);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _theme = signal<readonly string[]>(FALLBACK_CHART_RAMP);

  protected readonly option = computed(() =>
    buildAiCostStackedBarsOption(this.monthlyProviderCosts(), this._theme()),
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
    const ramp = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'].map(
      (token, index) => style.getPropertyValue(token).trim() || FALLBACK_CHART_RAMP[index],
    );
    this._theme.set(ramp);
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
