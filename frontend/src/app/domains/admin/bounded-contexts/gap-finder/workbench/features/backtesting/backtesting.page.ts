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
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { useBreadcrumbs, useGraphqlList, type DataTableData } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import {
  GapFinderBacktestRunStatusEnum,
  type GapFinderBacktestRun,
} from '@src/src/app/aurora.types';
import { BACKTEST_RUN_LIST_CONFIG } from '../../../backtest-run';
import { parseBacktestReport } from '../../data-access/backtesting.mapper';
import { buildBacktestRunsQueryVariables } from '../../data-access/backtesting.resolver';
import { DEFAULT_HORIZON } from '../../data-access/backtesting.types';
import { EngineVersionTable } from '../../ui/engine-version-table/engine-version-table.component';
import { deriveEngineVersionRows } from '../../ui/engine-version-table/engine-version-table.derive';
import { MonotonicityChart } from '../../ui/monotonicity-chart/monotonicity-chart.component';
import { SpreadMicrobars } from '../../ui/spread-microbars/spread-microbars.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';

@Component({
  selector: 'au-backtesting-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageShell,
    MonotonicityChart,
    SpreadMicrobars,
    EngineVersionTable,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  host: { class: 'block px-6 pb-6' },
  template: `
    <div *transloco="let t; scope: 'gap-finder'">
      <div class="mb-3">
        <h1 class="text-2xl font-bold tracking-tight">{{ t('gap-finder.backtesting.Title') }}</h1>
        <p class="text-muted-foreground text-sm">{{ t('gap-finder.backtesting.Subtitle') }}</p>
      </div>

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [emptyTitle]="t(emptyTitleKey())"
        [emptyDescription]="t(emptyDescriptionKey())"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        [degradedMessage]="t('gap-finder.backtesting.DegradedMessage')"
        (retry)="retry()"
        (emptyAction)="retry()"
      >
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
          @if (metrics(); as m) {
            <au-monotonicity-chart
              [bucketMeans]="m.bucketMeans"
              [isMonotonic]="m.isMonotonic"
              [engineVersion]="selectedReport()?.engineVersion ?? ''"
              [yearRange]="yearRange()"
              [monotonicLabel]="t('gap-finder.backtesting.Monotonic')"
              [notMonotonicLabel]="t('gap-finder.backtesting.NotMonotonic')"
            />
          }
          <div class="space-y-6">
            @if (metrics(); as m) {
              <section>
                <h2 class="mb-2 text-sm font-medium">
                  {{ t('gap-finder.backtesting.SpreadTitle') }}
                </h2>
                <au-spread-microbars
                  [subperiodStability]="m.subperiodStability"
                  [firstHalfLabel]="t('gap-finder.backtesting.FirstHalf')"
                  [secondHalfLabel]="t('gap-finder.backtesting.SecondHalf')"
                  [noDataLabel]="t('gap-finder.workbench.NoData')"
                />
              </section>
            }
            <section>
              <h2 class="mb-2 text-sm font-medium">
                {{ t('gap-finder.backtesting.EngineVersionTableTitle') }}
              </h2>
              <au-engine-version-table
                [rows]="engineVersionRows()"
                [versionHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnVersion')"
                [monotonicityHeaderLabel]="
                  t('gap-finder.backtesting.EngineVersionColumnMonotonicity')
                "
                [spreadHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnSpread')"
                [hitRateHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnHitRate')"
                [nHeaderLabel]="t('gap-finder.backtesting.EngineVersionColumnN')"
                [mostRecentLabel]="t('gap-finder.backtesting.MostRecent')"
                [monotonicLabel]="t('gap-finder.backtesting.Monotonic')"
                [notMonotonicLabel]="t('gap-finder.backtesting.NotMonotonic')"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
              />
            </section>
          </div>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class BacktestingPage {
  private readonly route = inject(ActivatedRoute);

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
    ),
  );

  readonly yearRange = computed(() => {
    const run = this.selectedRun();
    if (!run) return '';
    const start = new Date(run.periodStart).getUTCFullYear();
    const end = new Date(run.periodEnd).getUTCFullYear();
    return start === end ? `${start}` : `${start}–${end}`;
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

  retry(): void {
    this.hasFetchError.set(false);
    this.list.paginate(buildBacktestRunsQueryVariables()).subscribe({
      next: (data) => this.runs.set(data.rows),
      error: () => this.hasFetchError.set(true),
    });
  }
}
