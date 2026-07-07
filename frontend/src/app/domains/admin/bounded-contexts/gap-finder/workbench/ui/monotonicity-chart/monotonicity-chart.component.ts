/**
 * Dumb presentational wrapper: bars per verdict bucket for one horizon (spec `backtesting-view`,
 * "Monotonicity chart shows verdict-bucket bars with semantic ramp"). No data-access — inputs are
 * already the parsed `BacktestReport` slice; `buildMonotonicityOption` (pure, tested) does the
 * mapping.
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
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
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
  imports: [AuroraChart, HlmBadgeImports],
  host: { class: 'block' },
  template: `
    <div class="mb-2 flex items-center gap-2">
      @if (isMonotonic()) {
        <span
          class="border-transparent bg-green-500/10 text-green-600 dark:bg-green-500/20 dark:text-green-400"
          hlmBadge
        >
          {{ monotonicLabel() }}
        </span>
      } @else {
        <span
          hlmBadge
          variant="destructive"
        >
          {{ notMonotonicLabel() }}
        </span>
      }
    </div>
    <aurora-chart
      class="block h-64"
      [options]="option()"
    />
    <p class="text-muted-foreground mt-2 font-mono text-xs">
      engine {{ engineVersion() }} · n={{ totalN() }} · {{ yearRange() }}
    </p>
  `,
})
export class MonotonicityChart {
  readonly bucketMeans = input.required<VerdictBucketMean[]>();
  readonly isMonotonic = input.required<boolean>();
  readonly engineVersion = input.required<string>();
  readonly yearRange = input.required<string>();

  // Text is `input()` with Spanish defaults, not `*transloco` — mirrors `WorkbenchPageShell`'s
  // established pattern: the consuming page already wraps everything in its own
  // `*transloco scope:'gap-finder'` and passes the resolved strings down.
  readonly monotonicLabel = input('Monotónica');
  readonly notMonotonicLabel = input('No monotónica');

  protected readonly totalN = computed(() =>
    this.bucketMeans().reduce((sum, bucket) => sum + bucket.n, 0),
  );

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
    const success = style.getPropertyValue('--color-green-600').trim();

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
