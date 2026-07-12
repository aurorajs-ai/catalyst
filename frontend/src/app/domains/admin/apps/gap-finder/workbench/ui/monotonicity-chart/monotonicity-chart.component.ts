/**
 * Dumb presentational wrapper: bars per verdict bucket for one horizon (spec `backtesting-view`,
 * "Monotonicity chart shows verdict-bucket bars with semantic ramp"). No data-access — inputs are
 * already the parsed `BacktestReport` slice; `buildMonotonicityOption` (pure, tested) does the
 * mapping.
 *
 * The "Monotónica"/"No monotónica" badge and the "engine vX.Y · n = … · años" metadata line are
 * NOT rendered here — the page composes this chart inside `<au-workbench-card>`, which owns the
 * card header (title + inline badge + top-right metadata, design.md "Composición de widgets").
 * This component owns only the chart itself.
 *
 * `AuroraChart` is imported from its SUB-barrel (`@aurora/components/chart`), never the root
 * `@aurora` barrel — the root barrel deliberately excludes it (bundles ~186 KB of echarts) so it
 * only enters lazy routes. This component is only ever rendered from the lazy-loaded
 * `backtesting.page.ts`, so the exclusion's rationale holds.
 *
 * Theme re-render: `<aurora-chart>` re-applies ITS OWN theme keys (`textStyle`, `legend`, axis
 * colors, the 5-slot `--chart-*` palette) on a dark-mode/palette toggle, but it does NOT reach
 * into our per-bucket `itemStyle.color` values nested inside `series[0].data[]` — those are
 * resolved once and baked into the option object we hand it. So this component runs its OWN
 * (lighter) MutationObserver, mirroring `AuroraChart`'s approach, to recompute the resolved
 * destructive/muted/success colors and rebuild the option whenever the theme class changes.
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
// `@aurora/components/chart` is documentation shorthand in chart.stories.ts, not a real tsconfig
// path (only the bare `@aurora` barrel — which deliberately EXCLUDES AuroraChart — is mapped).
// `@src/*` -> `./*` is the established alias for reaching into `src/` from a BC file (same
// pattern as `@src/src/app/aurora.types` elsewhere in this codebase).
import { AuroraChart } from '@src/src/@aurora/components/chart';
import type { VerdictBucketMean } from '../../data-access/backtesting.types';
import { buildMonotonicityOption, type MonotonicityChartTheme } from './monotonicity-chart.options';

/** Debounce delay for theme-change recomputation, mirroring `AuroraChart`'s own debounce. */
const REINIT_DEBOUNCE_MS = 50;

/** Tailwind v4 default palette hex fallbacks — used only if the CSS custom property is empty
 * (e.g. an environment without real CSS, mirroring `AuroraChart`'s own fallback strategy). */
const FALLBACK_DESTRUCTIVE = '#dc2626'; // Tailwind red-600
const FALLBACK_MUTED_FOREGROUND = '#71717a'; // Tailwind zinc-500 (matches AuroraChart's own fallback)
const FALLBACK_SUCCESS = '#16a34a'; // Tailwind green-600

@Component({
  selector: 'au-monotonicity-chart',
  imports: [AuroraChart],
  host: { class: 'block' },
  template: `
    <aurora-chart
      class="block h-64"
      [options]="option()"
    />
  `,
})
export class MonotonicityChart {
  readonly bucketMeans = input.required<VerdictBucketMean[]>();

  private readonly _el = inject(ElementRef<HTMLElement>);
  private readonly _document = inject(DOCUMENT);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _theme = signal<MonotonicityChartTheme>({
    destructive: FALLBACK_DESTRUCTIVE,
    muted: FALLBACK_MUTED_FOREGROUND,
    success: FALLBACK_SUCCESS,
  });

  protected readonly option = computed(() =>
    buildMonotonicityOption(this.bucketMeans(), this._theme()),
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

    this._theme.set({
      destructive: destructive || FALLBACK_DESTRUCTIVE,
      muted: mutedForeground || FALLBACK_MUTED_FOREGROUND,
      success: success || FALLBACK_SUCCESS,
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
