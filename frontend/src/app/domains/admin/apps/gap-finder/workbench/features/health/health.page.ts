/**
 * V8 · Salud del sistema (add-gap-finder-system-health, design D5/D8,
 * `design_handoff_valuation_gap_finder/README.md` §V8). Composes the workbench foundations —
 * `WorkbenchPageHeader`, `WorkbenchPageShell` (5 states, only 3 used here), `WorkbenchCard` —
 * around the honest, server-aggregated `gapFinderSystemHealth` query (design D5). It is a DATA
 * view (dashboard-style, no `:id` selector), hence `WorkbenchPageShell` instead of the
 * `au-data-table` list pattern.
 *
 * `network-only` fetch (design D5/D8): a cached health snapshot would lie about what the crons/
 * sources are doing right now. The page owns the translated strings and every derive (design D8);
 * every child (`SourcesTable`, `CronsTable`, `StuckRunsCard`, `QuarantineCard`, `FxFreshnessCard`)
 * is a dumb renderer.
 *
 * State: `loading` while fetching, `error` after a failed fetch, `normal` otherwise — no `empty`
 * state (design D8/`health.derive.ts`'s `deriveHealthShellState`: sources/crons always have rows
 * from boot seeding, so an empty payload would be a real defect, not a legitimate "no data yet").
 *
 * Layout: grid `1.4fr 1fr` (design D8 mockup) — left: sources table + crons table stacked; right:
 * the honest "Backups y disco: fuera de Catalyst" note (proposal.md Out of scope — a deliberate
 * decision, not a placeholder). Below: a `1fr 1fr 1fr` row with the three pipeline cards
 * (extension approved beyond the mockup, design D5/D8). No self-link to `/health` in its own
 * `WorkbenchPageShell` (design D8 — task 11.1 skips this page).
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideActivity } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  fetchSystemHealth,
  refreshSourceHealth,
  type SystemHealth,
} from '../../data-access/system-health.graphql';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import { CronsTable } from './crons-table.component';
import { FxFreshnessCard } from './fx-freshness-card.component';
import {
  CRON_STATUS_LABEL_KEY,
  deriveHealthShellState,
  derivePipelineIsClean,
  SOURCE_HEALTH_LABEL_KEY,
  SOURCE_TYPE,
} from './health.derive';
import { QuarantineCard } from './quarantine-card.component';
import { SourcesTable } from './sources-table.component';
import { StuckRunsCard } from './stuck-runs-card.component';

const EMPTY_SYSTEM_HEALTH: SystemHealth = {
  sources: [],
  crons: [],
  pipeline: {
    stuckRuns: [],
    recentFailures: { count: 0, lastError: null },
    quarantine: { total: 0, groups: [] },
    fxFreshness: [],
  },
};

@Component({
  selector: 'au-health-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    SourcesTable,
    CronsTable,
    StuckRunsCard,
    QuarantineCard,
    FxFreshnessCard,
    HlmButtonImports,
  ],
  providers: [provideIcons({ lucideActivity }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.health.Title')"
        [subtitle]="t('gap-finder.health.Subtitle')"
        icon="lucideActivity"
      >
        <div actions>
          <button
            [disabled]="refreshing() || state() !== 'normal'"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="refresh()"
          >
            {{ t('gap-finder.health.RefreshButton') }}
          </button>
        </div>
      </au-workbench-page-header>

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        (retry)="load()"
      >
        <!-- Row 1: sources+crons (1.4fr) | backups/disk note (1fr) -->
        <div
          class="grid gap-4"
          style="grid-template-columns: 1.4fr 1fr"
        >
          <div class="space-y-4">
            <au-workbench-card [heading]="t('gap-finder.health.SourcesTitle')">
              <au-sources-table
                [sources]="systemHealth().sources"
                [columnLabels]="sourceColumnLabels()"
                [statusLabels]="sourceStatusLabels()"
                [typeLabels]="sourceTypeLabels()"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
                [emptyMessage]="t('gap-finder.health.NoSourcesFound')"
              />
            </au-workbench-card>

            <au-workbench-card [heading]="t('gap-finder.health.CronsTitle')">
              <au-crons-table
                [crons]="systemHealth().crons"
                [columnLabels]="cronColumnLabels()"
                [statusLabels]="cronStatusLabels()"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
                [emptyMessage]="t('gap-finder.health.NoCronsFound')"
              />
            </au-workbench-card>
          </div>

          <au-workbench-card [heading]="t('gap-finder.health.BackupsDiskTitle')">
            <p class="text-muted-foreground text-sm">
              {{ t('gap-finder.health.BackupsDiskNote') }}
            </p>
          </au-workbench-card>
        </div>

        <!-- Row 2: pipeline health (1fr 1fr 1fr), extension approved beyond the mockup (design D5) -->
        <div
          class="mt-4 grid gap-4"
          style="grid-template-columns: 1fr 1fr 1fr"
        >
          <au-workbench-card [heading]="t('gap-finder.health.StuckRunsTitle')">
            <au-stuck-runs-card
              [stuckRuns]="systemHealth().pipeline.stuckRuns"
              [recentFailures]="systemHealth().pipeline.recentFailures"
              [isClean]="pipelineIsClean()"
              [nowMs]="nowMs()"
              [cleanLabel]="t('gap-finder.health.PipelineCleanLabel')"
              [stuckLabel]="t('gap-finder.health.StuckLabel')"
              [recentFailuresLabel]="t('gap-finder.health.RecentFailuresLabel')"
              [lastErrorLabel]="t('gap-finder.health.LastErrorLabel')"
              [gateFailureScopeNote]="t('gap-finder.health.GateFailureScopeNote')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.health.QuarantineTitle')">
            <au-quarantine-card
              [quarantine]="systemHealth().pipeline.quarantine"
              [totalLabel]="t('gap-finder.health.QuarantineTotalLabel')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.health.FxFreshnessTitle')">
            <au-fx-freshness-card
              [rows]="systemHealth().pipeline.fxFreshness"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
              [rateDateLabel]="t('gap-finder.health.ColFxRateDate')"
              [ingestedAtLabel]="t('gap-finder.health.ColFxIngestedAt')"
            />
          </au-workbench-card>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class HealthPage {
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.SystemHealth' },
  ]);

  private readonly loading = signal(true);
  private readonly hasFetchError = signal(false);
  protected readonly refreshing = signal(false);
  readonly systemHealth = signal<SystemHealth>(EMPTY_SYSTEM_HEALTH);

  /** Injected `now` for the stuck-run relative-age derive — never a hidden `new Date()`/`Date.now()`. */
  protected readonly nowMs = signal(Date.now());

  readonly state = computed(() =>
    deriveHealthShellState({ loading: this.loading(), error: this.hasFetchError() }),
  );

  /** Pipeline "clean" positive state (design D8, judgment-day fix F7 — computed here, the card
   * only renders it, per D8's page-owns-derives rule). */
  protected readonly pipelineIsClean = computed(() =>
    derivePipelineIsClean(this.systemHealth().pipeline),
  );

  protected readonly sourceColumnLabels = computed(() => ({
    source: this.transloco.translate('gap-finder.health.ColSource'),
    type: this.transloco.translate('gap-finder.health.ColType'),
    lastCheck: this.transloco.translate('gap-finder.health.ColLastCheck'),
    latency: this.transloco.translate('gap-finder.health.ColLatency'),
    status: this.transloco.translate('gap-finder.health.ColStatus'),
  }));

  protected readonly cronColumnLabels = computed(() => ({
    cron: this.transloco.translate('gap-finder.health.ColCron'),
    cronExpression: this.transloco.translate('gap-finder.health.ColCronExpression'),
    lastRun: this.transloco.translate('gap-finder.health.ColLastRun'),
    status: this.transloco.translate('gap-finder.health.ColStatus'),
  }));

  protected readonly sourceStatusLabels = computed(() => ({
    [SOURCE_HEALTH_LABEL_KEY.HEALTHY]: this.transloco.translate('gap-finder.health.StatusHealthy'),
    [SOURCE_HEALTH_LABEL_KEY.DEGRADED]: this.transloco.translate(
      'gap-finder.health.StatusDegraded',
    ),
    [SOURCE_HEALTH_LABEL_KEY.DOWN]: this.transloco.translate('gap-finder.health.StatusDown'),
    [SOURCE_HEALTH_LABEL_KEY.UNKNOWN]: this.transloco.translate('gap-finder.health.StatusUnknown'),
  }));

  protected readonly sourceTypeLabels = computed(() => ({
    [SOURCE_TYPE.FUNDAMENTALS]: this.transloco.translate('gap-finder.health.TypeFundamentals'),
    [SOURCE_TYPE.FX]: this.transloco.translate('gap-finder.health.TypeFx'),
  }));

  protected readonly cronStatusLabels = computed(() => ({
    [CRON_STATUS_LABEL_KEY.OK]: this.transloco.translate('gap-finder.health.CronStatusOk'),
    [CRON_STATUS_LABEL_KEY.ERROR]: this.transloco.translate('gap-finder.health.CronStatusError'),
    [CRON_STATUS_LABEL_KEY.UNKNOWN]: this.transloco.translate(
      'gap-finder.health.CronStatusUnknown',
    ),
  }));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.hasFetchError.set(false);

    runInInjectionContext(this.injector, () => fetchSystemHealth()).subscribe({
      next: (systemHealth) => {
        this.systemHealth.set(systemHealth);
        this.nowMs.set(Date.now());
        this.loading.set(false);
      },
      error: () => {
        this.hasFetchError.set(true);
        this.loading.set(false);
      },
    });
  }

  /** Refreshes ONLY `sources[]` (design D5 — the mutation returns the updated sources, no second
   * round-trip); `crons`/`pipeline` stay as last fetched by `load()`. */
  refresh(): void {
    if (this.refreshing()) return;
    this.refreshing.set(true);

    runInInjectionContext(this.injector, () => refreshSourceHealth()).subscribe({
      next: (sources) => {
        this.systemHealth.update((current) => ({ ...current, sources }));
        this.refreshing.set(false);
      },
      error: () => {
        // error displayed by GRAPHQL_ERROR_HANDLER (Aurora error pipeline)
        this.refreshing.set(false);
      },
    });
  }
}
