/**
 * V4 · Evolución del ticker (design.md, `design_handoff_valuation_gap_finder/README.md` §V4).
 * Composes change 1/2's foundations — `WorkbenchPageHeader` (required), `WorkbenchPageShell` (5
 * states), `WorkbenchCard` — around `PriceEvolutionChart` (price line + study/decision markpoints)
 * and `StudyComparator` (Δ table between two studies). The page OWNS the translated strings and the
 * derivations (design.md Decision 3); both domain components stay dumb renderers.
 *
 * State (design.md Decision 4): `loading` (initial resolver load or an in-flight `retry()`),
 * `error` (a failed `retry()`), `empty` (`:companyId` did not resolve to a company — offers "back to
 * selector"), `degraded` (company exists but has no price series and/or no studies — amber banner,
 * FR-18-style honesty), `normal`.
 *
 * Earnings hitos (design.md TC3): NO data source exists (no module persists a series of results
 * dates) — the chart never renders that series; this page renders an honest i18n note instead.
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { listContainerClass, queryFindById, queryPaginate, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideChartLine } from '@ng-icons/lucide';
import {
  GapFinderDecisionOutcomeEnum,
  GapFinderStudyVerdictEnum,
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderHistoricalPrice,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { COMPANY_DETAIL_CONFIG } from '../../../company';
import { DECISION_LIST_CONFIG } from '../../../decision';
import { STUDY_LIST_CONFIG } from '../../../study';
import {
  DEFAULT_DECISION_OUTCOME_LABELS,
  mapDecisionMarkers,
  mapStudyMarkers,
} from '../../data-access/evolution-markers.derive';
import { paginateHistoricalPricesQuery, PRICE_FIELDS } from '../../data-access/evolution.graphql';
import {
  buildEvolutionDecisionsQueryVariables,
  buildEvolutionPriceQueryVariables,
  buildEvolutionStudiesQueryVariables,
  toChronologicalOrder,
  type EvolutionResolvedData,
} from '../../data-access/evolution.resolver';
import {
  DEFAULT_EVOLUTION_CHART_LABELS,
  PriceEvolutionChart,
} from '../../ui/price-evolution-chart/price-evolution-chart.component';
import type { EvolutionPricePoint } from '../../ui/price-evolution-chart/price-evolution-chart.options';
import {
  DEFAULT_COMPARISON_ROW_LABELS,
  StudyComparator,
} from '../../ui/study-comparator/study-comparator.component';
import type { ComparisonRowKind } from '../../ui/study-comparator/study-comparator.derive';
import { DEFAULT_VERDICT_LABELS } from '../../ui/verdict-scale/verdict-scale.component';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';

const EMPTY_RESOLVED: EvolutionResolvedData = {
  company: null,
  prices: [],
  studies: [],
  decisions: [],
};

@Component({
  selector: 'au-evolution-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    PriceEvolutionChart,
    StudyComparator,
  ],
  providers: [provideIcons({ lucideChartLine }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.evolution.Title')"
        [subtitle]="subtitle()"
        icon="lucideChartLine"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [emptyTitle]="t('gap-finder.evolution.NotFoundTitle')"
        [emptyDescription]="t('gap-finder.evolution.NotFoundDescription')"
        [emptyActionLabel]="t('gap-finder.evolution.BackToSelector')"
        [degradedMessage]="t('gap-finder.evolution.DegradedMessage')"
        (retry)="retry()"
        (emptyAction)="goToSelector()"
      >
        <au-workbench-card [heading]="t('gap-finder.evolution.ChartTitle')">
          <au-price-evolution-chart
            [priceSeries]="priceSeries()"
            [studyPoints]="studyPoints()"
            [decisionPoints]="decisionPoints()"
            [labels]="chartLabels()"
          />
          <p class="text-muted-foreground mt-2 text-xs">
            {{ t('gap-finder.evolution.EarningsNoSourceNote') }}
          </p>
        </au-workbench-card>

        <div class="mt-6">
          <au-workbench-card [heading]="t('gap-finder.evolution.ComparatorTitle')">
            <au-study-comparator
              [studies]="studies()"
              [verdictLabels]="verdictLabels()"
              [rowLabels]="rowLabels()"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
              [studyALabel]="t('gap-finder.evolution.ComparatorStudyA')"
              [studyBLabel]="t('gap-finder.evolution.ComparatorStudyB')"
              [degradedMessage]="t('gap-finder.evolution.ComparatorDegraded')"
            />
          </au-workbench-card>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class EvolutionPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Evolution' },
  ]);

  private readonly resolved = signal<EvolutionResolvedData>(
    (this.route.snapshot.data['data'] as EvolutionResolvedData | undefined) ?? EMPTY_RESOLVED,
  );
  private readonly hasFetchError = signal(false);
  private readonly isRefetching = signal(false);

  readonly company = computed(() => this.resolved().company);
  readonly priceRows = computed(() => this.resolved().prices);
  readonly studies = computed(() => this.resolved().studies);
  readonly decisions = computed(() => this.resolved().decisions);

  readonly priceSeries = computed<EvolutionPricePoint[]>(() =>
    this.priceRows().map((row) => ({ date: row.priceDate, close: row.close })),
  );

  readonly studyPoints = computed(() => mapStudyMarkers(this.studies()));

  protected readonly decisionOutcomeLabels = computed<Record<GapFinderDecisionOutcomeEnum, string>>(
    () => ({
      [GapFinderDecisionOutcomeEnum.ENTER]: this.tr(
        'DecisionOutcomeEnter',
        DEFAULT_DECISION_OUTCOME_LABELS[GapFinderDecisionOutcomeEnum.ENTER],
      ),
      [GapFinderDecisionOutcomeEnum.WAIT]: this.tr(
        'DecisionOutcomeWait',
        DEFAULT_DECISION_OUTCOME_LABELS[GapFinderDecisionOutcomeEnum.WAIT],
      ),
      [GapFinderDecisionOutcomeEnum.DISCARD]: this.tr(
        'DecisionOutcomeDiscard',
        DEFAULT_DECISION_OUTCOME_LABELS[GapFinderDecisionOutcomeEnum.DISCARD],
      ),
    }),
  );

  readonly decisionPoints = computed(() => {
    const studiesById = new Map(this.studies().map((study) => [study.id, study]));
    return mapDecisionMarkers(this.decisions(), studiesById, this.decisionOutcomeLabels());
  });

  protected readonly subtitle = computed(() => {
    const company = this.company();
    if (!company) return this.transloco.translate('gap-finder.evolution.Subtitle');
    return `${company.ticker} · ${company.name ?? ''}`.trim();
  });

  protected readonly chartLabels = computed(() => ({
    priceSeriesName: this.tr('ChartPriceSeries', DEFAULT_EVOLUTION_CHART_LABELS.priceSeriesName),
    studySeriesName: this.tr('ChartStudiesSeries', DEFAULT_EVOLUTION_CHART_LABELS.studySeriesName),
    decisionSeriesName: this.tr(
      'ChartDecisionsSeries',
      DEFAULT_EVOLUTION_CHART_LABELS.decisionSeriesName,
    ),
  }));

  protected readonly verdictLabels = computed<Record<GapFinderStudyVerdictEnum, string>>(() => ({
    [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: this.reportTr(
      'VerdictHighlyOvervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED],
    ),
    [GapFinderStudyVerdictEnum.OVERVALUED]: this.reportTr(
      'VerdictOvervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.OVERVALUED],
    ),
    [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: this.reportTr(
      'VerdictFairlyValued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.FAIRLY_VALUED],
    ),
    [GapFinderStudyVerdictEnum.UNDERVALUED]: this.reportTr(
      'VerdictUndervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.UNDERVALUED],
    ),
    [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: this.reportTr(
      'VerdictHighlyUndervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED],
    ),
  }));

  protected readonly rowLabels = computed<Record<ComparisonRowKind, string>>(() => ({
    verdict: this.tr('ComparatorRowVerdict', DEFAULT_COMPARISON_ROW_LABELS.verdict),
    fairValueBase: this.tr(
      'ComparatorRowFairValueBase',
      DEFAULT_COMPARISON_ROW_LABELS.fairValueBase,
    ),
    fairValueRange: this.tr(
      'ComparatorRowFairValueRange',
      DEFAULT_COMPARISON_ROW_LABELS.fairValueRange,
    ),
    price: this.tr('ComparatorRowPrice', DEFAULT_COMPARISON_ROW_LABELS.price),
    sentiment: this.tr('ComparatorRowSentiment', DEFAULT_COMPARISON_ROW_LABELS.sentiment),
  }));

  /**
   * `loading` -> initial resolver load already resolved by the time the component constructs
   * (`route.snapshot.data`), so this only reflects an in-flight `retry()`; `error` -> a failed
   * `retry()`; `empty` -> `:companyId` did not resolve to a company; `degraded` -> the company
   * exists but has no price series and/or no studies (design.md Decision 4); `normal` otherwise.
   */
  readonly state = computed<WorkbenchState>(() => {
    if (this.isRefetching()) return 'loading';
    if (this.hasFetchError()) return 'error';
    if (this.company() === null) return 'empty';
    if (this.priceRows().length === 0 || this.studies().length === 0) return 'degraded';
    return 'normal';
  });

  private tr(key: string, fallback: string): string {
    const fullKey = `gap-finder.evolution.${key}`;
    const translated = this.transloco.translate(fullKey);
    return translated === fullKey ? fallback : translated;
  }

  private reportTr(key: string, fallback: string): string {
    const fullKey = `gap-finder.report.${key}`;
    const translated = this.transloco.translate(fullKey);
    return translated === fullKey ? fallback : translated;
  }

  retry(): void {
    const companyId = this.route.snapshot.paramMap.get('companyId');
    if (!companyId) return;

    this.hasFetchError.set(false);
    this.isRefetching.set(true);

    forkJoin({
      company: queryFindById<GapFinderCompany>(
        COMPANY_DETAIL_CONFIG.queryObject,
        COMPANY_DETAIL_CONFIG.objectKey,
        companyId,
        COMPANY_DETAIL_CONFIG.fields,
      ),
      prices: queryPaginate<GapFinderHistoricalPrice>(
        paginateHistoricalPricesQuery,
        'pagination',
        PRICE_FIELDS,
        buildEvolutionPriceQueryVariables(companyId),
      ),
      studies: queryPaginate<GapFinderStudy>(
        STUDY_LIST_CONFIG.queryPagination,
        STUDY_LIST_CONFIG.paginationKey,
        STUDY_LIST_CONFIG.fields,
        buildEvolutionStudiesQueryVariables(companyId),
      ),
      decisions: queryPaginate<GapFinderDecision>(
        DECISION_LIST_CONFIG.queryPagination,
        DECISION_LIST_CONFIG.paginationKey,
        DECISION_LIST_CONFIG.fields,
        buildEvolutionDecisionsQueryVariables(companyId),
      ),
    }).subscribe({
      next: ({ company, prices, studies, decisions }) => {
        this.resolved.set({
          company,
          prices: toChronologicalOrder(prices.rows),
          studies: toChronologicalOrder(studies.rows),
          decisions: decisions.rows,
        });
        this.isRefetching.set(false);
      },
      error: () => {
        this.hasFetchError.set(true);
        this.isRefetching.set(false);
      },
    });
  }

  goToSelector(): void {
    void this.router.navigate(['/gap-finder/workbench/evolution']);
  }
}
