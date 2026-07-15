/**
 * V9 Backtesting page (design.md Decision 5, "Breakdown de V9"): composes `WorkbenchPageShell`
 * around the three domain components and derives `WorkbenchState` from the pre-loaded query. The
 * resolver (`backtestingResolver`) pre-loads `route.data['backtestRuns']`; this page owns the
 * REFETCH path (`retry()`) via a `useGraphqlList` composable, per catalyst-data-layer ("Component
 * (list/detail) -> composable; router resolver -> fetcher").
 *
 * Horizon selection: defaults to 12M (`DEFAULT_HORIZON`) — design.md Decision 4. "Selected run":
 * the most recently started `DONE` run (the query is pre-sorted `startedAt desc`), used to drive
 * the monotonicity chart + spread microbars. The engine-version table compares ALL parseable runs
 * grouped by `engineVersion`, independent of the "selected" one.
 *
 * Card chrome (V9 fidelity pass, gap #1): each of the three blocks is wrapped in
 * `<au-workbench-card>` — the page owns the card header content (title, inline badge, subtitle,
 * top-right mono metadata) since it is the only layer with both the translated strings AND the
 * derived metrics needed to build them; the child components (`MonotonicityChart`,
 * `SpreadMicrobars`, `EngineVersionTable`) stay dumb renderers of their own body content.
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { listContainerClass, useBreadcrumbs, useGraphqlList, type DataTableData } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideFlaskConical } from '@ng-icons/lucide';
import {
  GapFinderBacktestRunStatusEnum,
  type GapFinderBacktestRun,
} from '@src/src/app/aurora.types';
import { BACKTEST_RUN_LIST_CONFIG } from '../../../backtest-run';
import { parseBacktestReport } from '../../data-access/backtesting.mapper';
import { buildBacktestRunsQueryVariables } from '../../data-access/backtesting.resolver';
import { DEFAULT_HORIZON } from '../../data-access/backtesting.types';
import { fetchPostMortem } from '../../data-access/postmortem.graphql';
import { EngineVersionTable } from '../../ui/engine-version-table/engine-version-table.component';
import { deriveEngineVersionRows } from '../../ui/engine-version-table/engine-version-table.derive';
import { MonotonicityChart } from '../../ui/monotonicity-chart/monotonicity-chart.component';
import { SpreadMicrobars } from '../../ui/spread-microbars/spread-microbars.component';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';

@Component({
  selector: 'au-backtesting-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    MonotonicityChart,
    SpreadMicrobars,
    EngineVersionTable,
  ],
  providers: [provideIcons({ lucideFlaskConical }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.backtesting.Title')"
        [subtitle]="t('gap-finder.backtesting.Subtitle')"
        icon="lucideFlaskConical"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [emptyTitle]="t(emptyTitleKey())"
        [emptyDescription]="t(emptyDescriptionKey())"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        [degradedMessage]="t('gap-finder.backtesting.DegradedMessage')"
        (retry)="retry()"
        (emptyAction)="retry()"
      >
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
          @if (metrics(); as m) {
            <au-workbench-card
              [heading]="t('gap-finder.backtesting.MonotonicityTitle')"
              [subtitle]="t('gap-finder.backtesting.MonotonicitySubtitle')"
              [badgeLabel]="
                m.isMonotonic
                  ? t('gap-finder.backtesting.Monotonic')
                  : t('gap-finder.backtesting.NotMonotonic')
              "
              [badgeTone]="m.isMonotonic ? 'success' : 'destructive'"
              [metadata]="monotonicityMetadata()"
            >
              <au-monotonicity-chart [bucketMeans]="m.bucketMeans" />
            </au-workbench-card>
          }
          <div class="space-y-6">
            @if (metrics(); as m) {
              <au-workbench-card [heading]="t('gap-finder.backtesting.SpreadTitle')">
                <au-spread-microbars
                  [subperiodStability]="m.subperiodStability"
                  [firstHalfLabel]="t('gap-finder.backtesting.FirstHalf')"
                  [secondHalfLabel]="t('gap-finder.backtesting.SecondHalf')"
                  [noDataLabel]="t('gap-finder.workbench.NoData')"
                />
              </au-workbench-card>
            }
            <au-workbench-card [heading]="t('gap-finder.backtesting.EngineVersionTableTitle')">
              <au-engine-version-table
                [rows]="engineVersionRows()"
                [versionHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnVersion')"
                [monotonicityHeaderLabel]="
                  t('gap-finder.backtesting.EngineVersionColumnMonotonicity')
                "
                [spreadHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnSpread')"
                [hitRateHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnHitRate')"
                [nHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnN')"
                [hitRateFootnoteLabel]="t('gap-finder.backtesting.EngineVersionHitRateFootnote')"
                [mostRecentLabel]="t('gap-finder.backtesting.MostRecent')"
                [monotonicLabel]="t('gap-finder.backtesting.Monotonic')"
                [notMonotonicLabel]="t('gap-finder.backtesting.NotMonotonic')"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
              />
            </au-workbench-card>
          </div>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class BacktestingPage {
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);

  /**
   * Standalone page container spacing — the SAME shared convention every other screen uses
   * (`listContainerClass('standalone')` = `space-y-3 px-4 pt-2 pb-6 sm:px-6`), so the page header
   * sits at the exact same offset as `/dashboard` and the list screens. Do NOT hardcode bespoke
   * padding here.
   */
  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Backtesting' },
  ]);

  private readonly list = useGraphqlList<GapFinderBacktestRun>(BACKTEST_RUN_LIST_CONFIG);

  private readonly runs = signal<GapFinderBacktestRun[]>(
    (this.route.snapshot.data['backtestRuns'] as DataTableData<GapFinderBacktestRun> | undefined)
      ?.rows ?? [],
  );
  private readonly hasFetchError = signal(false);

  /**
   * Hit-rate por cubo del baremo (add-gap-finder-postmortem-review, task 7.1): the SAME
   * `gapFinderPostMortem.hitRateByVerdict` the V6 view reads, n-weighted into the engine-version
   * table's hit-rate column (`deriveEngineVersionRows`'s optional second argument). `null` while
   * loading/on error — the column simply stays "— sin dato" until it resolves, exactly the state
   * it was hardcoded to before this change (additive only, no contract change).
   */
  private readonly hitRateByVerdict = signal<Array<{ rate: number | null; n: number }>>([]);

  readonly selectedRun = computed(
    () => this.runs().find((run) => run.status === GapFinderBacktestRunStatusEnum.DONE) ?? null,
  );

  readonly selectedReport = computed(() => {
    const run = this.selectedRun();
    return run ? parseBacktestReport(run.params) : null;
  });

  readonly metrics = computed(() => this.selectedReport()?.horizons[DEFAULT_HORIZON] ?? null);

  readonly engineVersionRows = computed(() =>
    deriveEngineVersionRows(
      this.runs().map((run) => ({
        engineVersion: run.engineVersion,
        startedAt: run.startedAt,
        status: run.status,
        params: run.params,
      })),
      this.hitRateByVerdict(),
    ),
  );

  readonly yearRange = computed(() => {
    const run = this.selectedRun();
    if (!run) return '';
    const start = new Date(run.periodStart).getUTCFullYear();
    const end = new Date(run.periodEnd).getUTCFullYear();
    return start === end ? `${start}` : `${start}–${end}`;
  });

  /**
   * "engine vX.Y · n = … · años" metadata line, pinned top-right inside the monotonicity card
   * (design.md V9: "metadatos `engine v1.3 · n = 240 · 2016–2026`"). Literal mono text, not
   * translated — same convention as `SourceBadge`'s "FMP · 04/07 22:10" (a technical readout, not
   * a sentence).
   */
  private readonly totalN = computed(
    () => this.metrics()?.bucketMeans.reduce((sum, bucket) => sum + bucket.n, 0) ?? 0,
  );

  readonly monotonicityMetadata = computed(() => {
    const report = this.selectedReport();
    if (report === null) return '';
    return `engine v${report.engineVersion} · n = ${this.totalN()} · ${this.yearRange()}`;
  });

  private readonly hasPendingRun = computed(() =>
    this.runs().some(
      (run) =>
        run.status === GapFinderBacktestRunStatusEnum.RUNNING ||
        run.status === GapFinderBacktestRunStatusEnum.QUEUED,
    ),
  );

  /**
   * `loading` -> composable's in-flight flag; `error` -> a failed `retry()`; `empty` -> zero runs
   * OR runs exist but none is `DONE` yet (in-progress/queued/failed-only — see `emptyVariant`,
   * which distinguishes WHY so the copy never implies partial coverage that doesn't exist);
   * `degraded` -> a `DONE` run's report has partial coverage (`coverage.skipped > 0`) OR could not
   * be parsed at all (an honest "something's off" signal, not a silent fallback to `normal`);
   * `normal` otherwise.
   */
  readonly state = computed<WorkbenchState>(() => {
    if (this.list.loading()) return 'loading';
    if (this.hasFetchError()) return 'error';
    if (this.runs().length === 0) return 'empty';
    // Runs exist, but none reached DONE yet — this is NOT a partial-coverage situation (there is
    // no report to be partial), so it must not collapse into 'degraded' (the bug this fixes).
    if (this.selectedRun() === null) return 'empty';

    const report = this.selectedReport();
    if (report === null) return 'degraded';
    if (report.coverage.skipped > 0) return 'degraded';
    return 'normal';
  });

  /**
   * Sub-classifies WHY the state is `'empty'`, so the page can pick the right copy without the
   * shell claiming partial coverage: `'zero'` (no runs at all), `'pending'` (runs exist, at least
   * one RUNNING/QUEUED, none DONE), `'failedOnly'` (runs exist, all FAILED, none DONE). `null`
   * when `state()` is not `'empty'`.
   */
  readonly emptyVariant = computed<'zero' | 'pending' | 'failedOnly' | null>(() => {
    if (this.state() !== 'empty') return null;
    if (this.runs().length === 0) return 'zero';
    return this.hasPendingRun() ? 'pending' : 'failedOnly';
  });

  readonly emptyTitleKey = computed(() => {
    switch (this.emptyVariant()) {
      case 'pending':
        return 'gap-finder.backtesting.PendingTitle';
      case 'failedOnly':
        return 'gap-finder.backtesting.FailedOnlyTitle';
      default:
        return 'gap-finder.backtesting.EmptyTitle';
    }
  });

  readonly emptyDescriptionKey = computed(() => {
    switch (this.emptyVariant()) {
      case 'pending':
        return 'gap-finder.backtesting.PendingDescription';
      case 'failedOnly':
        return 'gap-finder.backtesting.FailedOnlyDescription';
      default:
        return 'gap-finder.backtesting.EmptyDescription';
    }
  });

  constructor() {
    // Fires-and-forgets: a failed fetch just leaves `hitRateByVerdict` empty (column stays
    // "— sin dato", exactly the pre-task-7.1 state) — it never blocks or degrades this page,
    // whose OWN contract is the backtest-run data, not the post-mortem.
    runInInjectionContext(this.injector, () => fetchPostMortem()).subscribe({
      next: (postMortem) => this.hitRateByVerdict.set(postMortem.hitRateByVerdict),
      error: () => this.hitRateByVerdict.set([]),
    });
  }

  retry(): void {
    this.hasFetchError.set(false);
    this.list.paginate(buildBacktestRunsQueryVariables()).subscribe({
      next: (data) => this.runs.set(data.rows),
      error: () => this.hasFetchError.set(true),
    });
  }
}
