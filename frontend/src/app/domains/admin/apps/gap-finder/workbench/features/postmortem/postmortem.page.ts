/**
 * V6 · Post-mortem («espejo del analista» — design D7, `design_handoff_valuation_gap_finder/
 * README.md` §V6). Composes the workbench foundations — `WorkbenchPageHeader`, `WorkbenchPageShell`
 * (5 states), `WorkbenchCard` — around the honest, server-aggregated `gapFinderPostMortem` query
 * (design D5). It is a DATA view (dashboard-style, no `:id` selector), hence `WorkbenchPageShell`
 * instead of the `au-data-table` list pattern.
 *
 * `network-only` fetch (design D5/D7): a cached post-mortem would lie about what the shadow cron
 * has matured so far. The page owns the translated strings and every derive (design D7); every
 * child (`OmissionCostCard`, `WaitEfficacyCard`, `PnlAlphaCard`, `HitRateSummary`, `AlphaBadge`) is
 * a dumb renderer.
 *
 * State (design Risks): `loading` while fetching, `error` after a failed fetch, `empty` when NO
 * bucket has any matured data yet (honest "aún no hay horizontes madurados" — the shadow cron just
 * started, this is expected at first, NOT an error), `normal` otherwise. No `degraded` state: the
 * query never calls the live source, so there is no partial-degradation signal to report.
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
import { lucideTelescope } from '@ng-icons/lucide';
import type {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderStudyVerdictEnum,
} from '@src/src/app/aurora.types';
import { fetchPostMortem, type PostMortem } from '../../data-access/postmortem.graphql';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import { HitRateSummary } from './hit-rate-summary.component';
import { OmissionCostCard } from './omission-cost-card.component';
import { PnlAlphaCard } from './pnl-alpha-card.component';
import { derivePostMortemState } from './postmortem.derive';
import { WaitEfficacyCard } from './wait-efficacy-card.component';

const EMPTY_POST_MORTEM: PostMortem = {
  omissionCostByCategory: [],
  waitEfficacy: { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 },
  positionsPnl: {
    overall: { meanRealizedPnlPct: null, n: 0, alphaVsSectorPct: null, alphaVsMarketPct: null },
    byExitReason: [],
  },
  postSaleReturn: { meanDeltaPct: null, n: 0 },
  hitRateByVerdict: [],
};

const DISCARD_CATEGORY_KEY: Record<GapFinderDecisionDiscardCategoryEnum, string> = {
  DEBT: 'DEBT',
  MOAT: 'MOAT',
  VALUATION: 'VALUATION',
  COMPLEXITY: 'COMPLEXITY',
  SECTOR: 'SECTOR',
  OTHER: 'OTHER',
} as Record<GapFinderDecisionDiscardCategoryEnum, string>;

const VERDICT_KEY: Record<GapFinderStudyVerdictEnum, string> = {
  HIGHLY_OVERVALUED: 'VerdictHighlyOvervalued',
  OVERVALUED: 'VerdictOvervalued',
  FAIRLY_VALUED: 'VerdictFairlyValued',
  UNDERVALUED: 'VerdictUndervalued',
  HIGHLY_UNDERVALUED: 'VerdictHighlyUndervalued',
} as Record<GapFinderStudyVerdictEnum, string>;

@Component({
  selector: 'au-postmortem-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    NullableValue,
    OmissionCostCard,
    WaitEfficacyCard,
    PnlAlphaCard,
    HitRateSummary,
  ],
  providers: [provideIcons({ lucideTelescope }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.postmortem.Title')"
        [subtitle]="t('gap-finder.postmortem.Subtitle')"
        icon="lucideTelescope"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [emptyTitle]="t('gap-finder.postmortem.EmptyTitle')"
        [emptyDescription]="t('gap-finder.postmortem.EmptyDescription')"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        (retry)="load()"
        (emptyAction)="load()"
      >
        <!-- Row 1: 1.3fr 1fr 1fr -->
        <div
          class="grid gap-4"
          style="grid-template-columns: 1.3fr 1fr 1fr"
        >
          <au-workbench-card [heading]="t('gap-finder.postmortem.OmissionCostTitle')">
            <au-omission-cost-card
              [buckets]="postMortem().omissionCostByCategory"
              [categoryLabels]="discardCategoryLabels()"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.postmortem.WaitEfficacyTitle')">
            <au-wait-efficacy-card
              [waitEfficacy]="postMortem().waitEfficacy"
              [statLabel]="t('gap-finder.postmortem.WaitEfficacyStatLabel')"
              [reachedExecutedLabel]="t('gap-finder.postmortem.ReachedExecuted')"
              [reachedNotExecutedLabel]="t('gap-finder.postmortem.ReachedNotExecuted')"
              [notReachedLabel]="t('gap-finder.postmortem.NotReached')"
              [frankNoteTemplate]="t('gap-finder.postmortem.FrankNote')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.postmortem.PnlAlphaTitle')">
            <au-pnl-alpha-card
              [overall]="postMortem().positionsPnl.overall"
              [sampleLabel]="t('gap-finder.postmortem.PnlSampleLabel')"
              [sectorLabel]="t('gap-finder.postmortem.SectorBenchmarkLabel')"
              [marketLabel]="t('gap-finder.postmortem.MarketBenchmarkLabel')"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
              [caveatLabel]="t('gap-finder.postmortem.AlphaCaveat')"
            />
          </au-workbench-card>
        </div>

        <!-- Row 2: 1fr 1.3fr -->
        <div
          class="mt-4 grid gap-4"
          style="grid-template-columns: 1fr 1.3fr"
        >
          <au-workbench-card [heading]="t('gap-finder.postmortem.PostSaleReturnTitle')">
            <p class="font-mono text-2xl font-semibold">
              <au-nullable-value
                [value]="postMortem().postSaleReturn.meanDeltaPct"
                [digits]="1"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
                suffix="pp"
              />
            </p>
            <p class="text-muted-foreground text-xs">
              {{ t('gap-finder.postmortem.PostSaleReturnHint') }} (n =
              {{ formatEsNumber(postMortem().postSaleReturn.n, 0) }})
            </p>
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.postmortem.HitRateTitle')">
            <au-hit-rate-summary
              [buckets]="postMortem().hitRateByVerdict"
              [verdictLabels]="verdictLabels()"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
            />
          </au-workbench-card>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class PostMortemPage {
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.PostMortem' },
  ]);

  protected readonly formatEsNumber = formatEsNumber;

  private readonly loading = signal(true);
  private readonly hasFetchError = signal(false);
  readonly postMortem = signal<PostMortem>(EMPTY_POST_MORTEM);

  readonly state = computed(() =>
    derivePostMortemState({
      loading: this.loading(),
      error: this.hasFetchError(),
      postMortem: this.postMortem(),
    }),
  );

  protected readonly discardCategoryLabels = computed<
    Record<GapFinderDecisionDiscardCategoryEnum, string>
  >(() =>
    this.translatedLabelMap('gap-finder.decisions.DiscardCategoryOptions', DISCARD_CATEGORY_KEY),
  );

  protected readonly verdictLabels = computed<Record<GapFinderStudyVerdictEnum, string>>(() =>
    this.translatedLabelMap('gap-finder.report', VERDICT_KEY),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.hasFetchError.set(false);

    runInInjectionContext(this.injector, () => fetchPostMortem()).subscribe({
      next: (postMortem) => {
        this.postMortem.set(postMortem);
        this.loading.set(false);
      },
      error: () => {
        this.hasFetchError.set(true);
        this.loading.set(false);
      },
    });
  }

  private translatedLabelMap<TEnum extends string>(
    prefix: string,
    keyMap: Record<TEnum, string>,
  ): Record<TEnum, string> {
    const entries = Object.entries(keyMap) as [TEnum, string][];
    return Object.fromEntries(
      entries.map(([enumValue, key]) => [enumValue, this.transloco.translate(`${prefix}.${key}`)]),
    ) as Record<TEnum, string>;
  }
}
