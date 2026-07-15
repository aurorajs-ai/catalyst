/**
 * V3 · Informe — cabecera-veredicto + secciones/matriz (spec `report-verdict-header`; design.md
 * Decision 3). Composes change 1's foundations — `WorkbenchPageHeader` (required),
 * `WorkbenchPageShell` (5 states), `WorkbenchCard`, `NullableValue`/`formatEsNumber`,
 * `listContainerClass('standalone')` — around the domain components. The page OWNS the translated
 * strings and the derivations; the child components stay dumb renderers (design.md Decision 3).
 *
 * State (design.md Decision 4): derived from the resolved study — `loading` (refetch in flight),
 * `error` (query failed), `empty` (id not found → action back to the selector), `degraded` (study
 * present but the fair-value range came back NULL — a degraded snapshot, FR-18), `normal`.
 *
 * Layout (design_handoff_valuation_gap_finder/README.md §V3): full-width verdict-header card on
 * top, then a 2-column grid — LEFT = `ReportSections` (13-section narrative, "sin dato" until the
 * AI narrative layer exists), RIGHT = `SentimentMatrix` (3×3 grid, "sin dato de sentimiento" until
 * the sentiment layer exists) stacked above the Δ-vs-previous card. Evolución/Exportar stay
 * disabled placeholders (V4/renderer absent).
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { listContainerClass, useBreadcrumbs, useGraphqlFindById } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideFileChartColumn } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { STUDY_DETAIL_CONFIG } from '../../../study';
import {
  parseReportAppendix,
  parseReportSections,
  parseStudyDelta,
} from '../../data-access/report.mapper';
import { buildStudyReportConstraint } from '../../data-access/report.resolver';
import type { StudyDeltaAttribution, StudyDeltaView } from '../../data-access/report.types';
import {
  DebtTrafficLight,
  DEFAULT_DEBT_LEVEL_LABELS,
  DEFAULT_DEBT_RELATIVE_LABELS,
} from '../../ui/debt-traffic-light/debt-traffic-light.component';
import {
  type DebtAbsoluteLevel,
  type DebtRelativePosition,
} from '../../ui/debt-traffic-light/debt.derive';
import { DEFAULT_ATTRIBUTION_LABELS, DeltaCard } from '../../ui/delta-card/delta-card.component';
import { FairValueRange } from '../../ui/fair-value-range/fair-value-range.component';
import { ReportSections } from '../../ui/report-sections/report-sections.component';
import {
  DEFAULT_SENTIMENT_COLUMN_LABELS,
  DEFAULT_VALUATION_ROW_LABELS,
  SentimentMatrix,
  type SentimentColumn,
} from '../../ui/sentiment-matrix/sentiment-matrix.component';
import type { ValuationRow } from '../../ui/sentiment-matrix/sentiment-matrix.derive';
import { SentimentPercentiles } from '../../ui/sentiment-percentiles/sentiment-percentiles.component';
import { SourceBadge } from '../../ui/source-badge/source-badge.component';
import {
  DEFAULT_VERDICT_LABELS,
  VerdictScale,
} from '../../ui/verdict-scale/verdict-scale.component';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';

@Component({
  selector: 'au-report-page',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    VerdictScale,
    FairValueRange,
    DebtTrafficLight,
    SentimentPercentiles,
    SourceBadge,
    DeltaCard,
    ReportSections,
    SentimentMatrix,
  ],
  providers: [provideIcons({ lucideFileChartColumn }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.report.Title')"
        [subtitle]="t('gap-finder.report.Subtitle')"
        icon="lucideFileChartColumn"
      >
        <div actions>
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="goToDecide()"
          >
            {{ t('gap-finder.report.Decide') }}
          </button>
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="goToEvolution()"
          >
            {{ t('gap-finder.report.Evolution') }}
          </button>
          <!-- "Exportar" stays a disabled placeholder — needs the fullReport narrative-section
               renderer, still inexistent (out of scope for this change; follow-up). -->
          <button
            hlmBtn
            variant="outline"
            size="sm"
            disabled
          >
            {{ t('gap-finder.report.Export') }}
          </button>
        </div>
      </au-workbench-page-header>

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [emptyTitle]="t('gap-finder.report.NotFoundTitle')"
        [emptyDescription]="t('gap-finder.report.NotFoundDescription')"
        [emptyActionLabel]="t('gap-finder.report.BackToSelector')"
        [degradedMessage]="t('gap-finder.report.DegradedMessage')"
        (retry)="retry()"
        (emptyAction)="goToSelector()"
      >
        @if (study(); as s) {
          <au-workbench-card [heading]="t('gap-finder.report.VerdictHeaderTitle')">
            <!-- Identity row: ticker + name + badges -->
            <div class="mb-4 flex flex-wrap items-center gap-3">
              <span class="font-mono text-lg font-bold">{{ s.company?.ticker ?? '—' }}</span>
              <span class="text-muted-foreground">{{ s.company?.name ?? '' }}</span>
              <span class="flex flex-wrap items-center gap-2 text-xs">
                @if (s.company?.reportingCurrency; as currency) {
                  <span class="bg-muted text-muted-foreground rounded-full px-2 py-0.5 font-mono">
                    {{ currency }}
                  </span>
                }
                <span class="bg-muted text-muted-foreground rounded-full px-2 py-0.5 font-mono">
                  {{ studyDateLabel() }} · {{ engineVersionBadge() }}
                </span>
                <au-source-badge
                  [timestamp]="generatedAt()"
                  [fallbackTimestamp]="s.createdAt ?? null"
                />
              </span>
            </div>

            <!-- 3-column grid: VerdictScale | FairValueRange | Debt+Sentiment -->
            <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1.5fr_1fr]">
              <au-verdict-scale
                [verdict]="s.verdict"
                [upsideBasePct]="s.upsideBasePct ?? null"
                [timestamp]="generatedAt()"
                [verdictLabels]="verdictLabels()"
                [marginOfSafetyLabel]="t('gap-finder.report.MarginOfSafety')"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
              />

              <au-fair-value-range
                [low]="s.fairValueLow ?? null"
                [base]="s.fairValueBase ?? null"
                [high]="s.fairValueHigh ?? null"
                [price]="s.price"
                [upsideBasePct]="s.upsideBasePct ?? null"
                [currency]="s.company?.reportingCurrency ?? null"
                [bearLabel]="t('gap-finder.report.Bear')"
                [baseLabel]="t('gap-finder.report.Base')"
                [bullLabel]="t('gap-finder.report.Bull')"
                [currentPriceLabel]="t('gap-finder.report.CurrentPrice')"
                [noDataLabel]="t('gap-finder.workbench.NoData')"
                [noDataMessage]="t('gap-finder.report.FairValueNoData')"
              />

              <div class="space-y-4">
                <div>
                  <p class="text-muted-foreground mb-2 text-xs font-medium">
                    {{ t('gap-finder.report.DebtTitle') }}
                  </p>
                  <au-debt-traffic-light
                    [netDebtEbitda]="s.netDebtEbitda ?? null"
                    [peerMedianNetDebtEbitda]="s.peerMedianNetDebtEbitda ?? null"
                    [debtEquity]="s.debtEquity ?? null"
                    [interestCoverage]="s.interestCoverage ?? null"
                    [timestamp]="generatedAt()"
                    [netDebtEbitdaLabel]="t('gap-finder.report.NetDebtEbitda')"
                    [debtEquityLabel]="t('gap-finder.report.DebtEquity')"
                    [interestCoverageLabel]="t('gap-finder.report.InterestCoverage')"
                    [levelLabels]="debtLevelLabels()"
                    [relativeLabels]="debtRelativeLabels()"
                    [noDataLabel]="t('gap-finder.workbench.NoData')"
                  />
                </div>
                <div>
                  <p class="text-muted-foreground mb-2 text-xs font-medium">
                    {{ t('gap-finder.report.SentimentTitle') }}
                  </p>
                  <au-sentiment-percentiles
                    [shortTermLabel]="t('gap-finder.report.SentimentShort')"
                    [mediumTermLabel]="t('gap-finder.report.SentimentMedium')"
                    [longTermLabel]="t('gap-finder.report.SentimentLong')"
                    [noDataLabel]="t('gap-finder.workbench.NoData')"
                    [explanation]="t('gap-finder.report.SentimentExplanation')"
                  />
                </div>
              </div>
            </div>
          </au-workbench-card>

          <!-- 2-column grid (design.md §V3 "fila inferior"): LEFT = report sections, RIGHT =
               sentiment matrix + Δ card stacked. -->
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
            <au-workbench-card [heading]="t('gap-finder.report.SectionsTitle')">
              <au-report-sections
                [sections]="reportSections()"
                [emptyTitle]="t('gap-finder.report.SectionsEmptyTitle')"
                [emptyMessage]="t('gap-finder.report.SectionsEmptyMessage')"
                [wordsLabel]="t('gap-finder.report.SectionsWordsLabel')"
                [subtitle]="t('gap-finder.report.SectionsSubtitle')"
              />
            </au-workbench-card>

            <div class="flex flex-col gap-6">
              <au-workbench-card [heading]="t('gap-finder.report.SentimentMatrixTitle')">
                <au-sentiment-matrix
                  [verdict]="s.verdict"
                  [ticker]="s.company?.ticker ?? null"
                  [valuationRowLabels]="valuationRowLabels()"
                  [sentimentColumnLabels]="sentimentColumnLabels()"
                  [noSentimentDataNote]="t('gap-finder.report.SentimentMatrixNoSentimentData')"
                  [contrarianNote]="t('gap-finder.report.SentimentMatrixContrarianNote')"
                />
              </au-workbench-card>

              @if (delta(); as d) {
                <au-workbench-card [heading]="t('gap-finder.report.DeltaTitle')">
                  <au-delta-card
                    [attributionLabels]="attributionLabels()"
                    [delta]="d"
                    [noPreviousMessage]="t('gap-finder.report.DeltaNoPrevious')"
                    [comparabilityWarning]="t('gap-finder.report.DeltaComparabilityWarning')"
                    [deltaScoreLabel]="t('gap-finder.report.DeltaScore')"
                    [deltaUpsideLabel]="t('gap-finder.report.DeltaUpside')"
                    [verdictTransitionLabel]="t('gap-finder.report.DeltaVerdictTransition')"
                    [verdictLabels]="verdictLabels()"
                    [noDataLabel]="t('gap-finder.workbench.NoData')"
                  />
                </au-workbench-card>
              }
            </div>
          </div>
        }
      </au-workbench-page-shell>
    </div>
  `,
})
export default class ReportPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Report' },
  ]);

  private readonly finder = useGraphqlFindById<GapFinderStudy>(
    STUDY_DETAIL_CONFIG.queryObject,
    STUDY_DETAIL_CONFIG.objectKey,
    STUDY_DETAIL_CONFIG.fields,
  );

  readonly study = signal<GapFinderStudy | null>(
    (this.route.snapshot.data['study'] as GapFinderStudy | null | undefined) ?? null,
  );
  private readonly hasFetchError = signal(false);

  readonly appendix = computed(() => parseReportAppendix(this.study()?.fullReport ?? null));
  readonly delta = computed<StudyDeltaView | null>(() =>
    parseStudyDelta(this.study()?.fullReport ?? null),
  );
  readonly reportSections = computed(() => parseReportSections(this.study()?.fullReport ?? null));

  readonly generatedAt = computed(() => this.appendix()?.generatedAt ?? null);

  readonly engineVersionBadge = computed(() => {
    const version = this.appendix()?.engineVersion;
    return version
      ? `engine v${version}`
      : this.transloco.translate('gap-finder.report.EngineUnknown');
  });

  readonly studyDateLabel = computed(() => {
    const study = this.study();
    if (!study) return '';
    return new Date(study.studyDate).toLocaleDateString('es-ES');
  });

  /**
   * `loading` -> composable's in-flight flag; `error` -> a failed `retry()`; `empty` -> the id did
   * not resolve to a study (not-found → offer "back to selector"); `degraded` -> the study exists
   * but its fair-value range came back NULL (a degraded snapshot, FR-18 — the header renders with
   * "sin dato" chips over an amber banner); `normal` otherwise.
   */
  readonly state = computed<WorkbenchState>(() => {
    if (this.finder.loading()) return 'loading';
    if (this.hasFetchError()) return 'error';
    const study = this.study();
    if (study === null) return 'empty';
    if (study.fairValueBase === null || study.fairValueBase === undefined) return 'degraded';
    return 'normal';
  });

  // Translated label maps handed to the dumb components (which default to Spanish). Built here
  // because the page is the only layer inside a `*transloco` scope with the TranslocoService.
  readonly verdictLabels = computed<Record<GapFinderStudyVerdictEnum, string>>(() => ({
    [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: this.tr(
      'VerdictHighlyOvervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED],
    ),
    [GapFinderStudyVerdictEnum.OVERVALUED]: this.tr(
      'VerdictOvervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.OVERVALUED],
    ),
    [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: this.tr(
      'VerdictFairlyValued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.FAIRLY_VALUED],
    ),
    [GapFinderStudyVerdictEnum.UNDERVALUED]: this.tr(
      'VerdictUndervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.UNDERVALUED],
    ),
    [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: this.tr(
      'VerdictHighlyUndervalued',
      DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED],
    ),
  }));

  readonly debtLevelLabels = computed<Record<DebtAbsoluteLevel, string>>(() => ({
    low: this.tr('DebtLevelLow', DEFAULT_DEBT_LEVEL_LABELS.low),
    normal: this.tr('DebtLevelNormal', DEFAULT_DEBT_LEVEL_LABELS.normal),
    elevated: this.tr('DebtLevelElevated', DEFAULT_DEBT_LEVEL_LABELS.elevated),
    high: this.tr('DebtLevelHigh', DEFAULT_DEBT_LEVEL_LABELS.high),
    unknown: this.tr('DebtLevelUnknown', DEFAULT_DEBT_LEVEL_LABELS.unknown),
  }));

  readonly debtRelativeLabels = computed<Record<DebtRelativePosition, string>>(() => ({
    above: this.tr('DebtRelativeAbove', DEFAULT_DEBT_RELATIVE_LABELS.above),
    below: this.tr('DebtRelativeBelow', DEFAULT_DEBT_RELATIVE_LABELS.below),
    inline: this.tr('DebtRelativeInline', DEFAULT_DEBT_RELATIVE_LABELS.inline),
    unknown: this.tr('DebtRelativeUnknown', DEFAULT_DEBT_RELATIVE_LABELS.unknown),
  }));

  readonly valuationRowLabels = computed<Record<ValuationRow, string>>(() => ({
    overvalued: this.tr('SentimentMatrixRowOvervalued', DEFAULT_VALUATION_ROW_LABELS.overvalued),
    fair: this.tr('SentimentMatrixRowFair', DEFAULT_VALUATION_ROW_LABELS.fair),
    undervalued: this.tr('SentimentMatrixRowUndervalued', DEFAULT_VALUATION_ROW_LABELS.undervalued),
  }));

  readonly sentimentColumnLabels = computed<Record<SentimentColumn, string>>(() => ({
    negative: this.tr('SentimentMatrixColNegative', DEFAULT_SENTIMENT_COLUMN_LABELS.negative),
    neutral: this.tr('SentimentMatrixColNeutral', DEFAULT_SENTIMENT_COLUMN_LABELS.neutral),
    positive: this.tr('SentimentMatrixColPositive', DEFAULT_SENTIMENT_COLUMN_LABELS.positive),
  }));

  readonly attributionLabels = computed<Record<StudyDeltaAttribution, string>>(() => ({
    price: this.tr('DeltaAttributionPrice', DEFAULT_ATTRIBUTION_LABELS.price),
    fundamentals: this.tr('DeltaAttributionFundamentals', DEFAULT_ATTRIBUTION_LABELS.fundamentals),
    composition_changed: this.tr(
      'DeltaAttributionCompositionChanged',
      DEFAULT_ATTRIBUTION_LABELS.composition_changed,
    ),
  }));

  private tr(key: string, fallback: string): string {
    const translated = this.transloco.translate(`gap-finder.report.${key}`);
    // Transloco echoes the key back when a translation is missing — fall back to the component's
    // Spanish default rather than showing a raw key.
    return translated === `gap-finder.report.${key}` ? fallback : translated;
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.hasFetchError.set(false);
    // Re-fetch with the SAME constraint the resolver applies, so `company` eager-loads on refetch
    // too (memory `graphql_fields_vs_sequelize_include`).
    this.finder.findById(id, { constraint: buildStudyReportConstraint() }).subscribe({
      next: (data) => this.study.set(data),
      error: () => this.hasFetchError.set(true),
    });
  }

  goToSelector(): void {
    void this.router.navigate(['/gap-finder/workbench/report']);
  }

  /** Wires the V3 header's "Evolución" button to the V4 view (design.md Decision 1) — navigates to
   * the STUDY'S company (`study.companyId`, NOT NULL), never the ticker (BR-GAPFINDER-006). */
  goToEvolution(): void {
    const study = this.study();
    if (!study) return;
    void this.router.navigate(['/gap-finder/workbench/evolution', study.companyId]);
  }

  /** Wires the V3 header's "Decidir" button to the V5 view (add-gap-finder-decisions-watchlist,
   * design D1) — the study travels as route param so the DecisionFlow renders anchored to it. */
  goToDecide(): void {
    const study = this.study();
    if (!study) return;
    void this.router.navigate(['/gap-finder/workbench/decisions', study.id]);
  }
}
