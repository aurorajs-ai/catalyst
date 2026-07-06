/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder
 */
import { gapFinderAiPriceTable } from '@app/gap-finder/ai-price';
import { gapFinderAiTaskConfigTable } from '@app/gap-finder/ai-task-config';
import { gapFinderAiUsageTable } from '@app/gap-finder/ai-usage';
import { gapFinderAnalystEstimateTable } from '@app/gap-finder/analyst-estimate';
import { gapFinderAnnualFinancialTable } from '@app/gap-finder/annual-financial';
import { gapFinderBacktestResultTable } from '@app/gap-finder/backtest-result';
import { gapFinderBacktestRunTable } from '@app/gap-finder/backtest-run';
import { gapFinderCompanyTable } from '@app/gap-finder/company';
import { gapFinderDecisionTable } from '@app/gap-finder/decision';
import { gapFinderDecisionReviewTable } from '@app/gap-finder/decision-review';
import { gapFinderFxRateTable } from '@app/gap-finder/fx-rate';
import { gapFinderHistoricalPriceTable } from '@app/gap-finder/historical-price';
import { gapFinderIngestionQuarantineTable } from '@app/gap-finder/ingestion-quarantine';
import { gapFinderInvestmentIdeaTable } from '@app/gap-finder/investment-idea';
import { gapFinderMarketShareTable } from '@app/gap-finder/market-share';
import { gapFinderPeerGroupTable } from '@app/gap-finder/peer-group';
import { gapFinderPositionTable } from '@app/gap-finder/position';
import { gapFinderPositionEventTable } from '@app/gap-finder/position-event';
import { gapFinderSentimentSnapshotTable } from '@app/gap-finder/sentiment-snapshot';
import { gapFinderSourceRegistryTable } from '@app/gap-finder/source-registry';
import { gapFinderSpecialSituationTable } from '@app/gap-finder/special-situation';
import { gapFinderStudyTable } from '@app/gap-finder/study';
import { gapFinderStudyRunTable } from '@app/gap-finder/study-run';
import { gapFinderTickerHistoryTable } from '@app/gap-finder/ticker-history';
import { gapFinderWatchlistItemTable } from '@app/gap-finder/watchlist-item';
import { defineRelations } from 'drizzle-orm';

export const gapFinderSchema = {
  gapFinderCompany: gapFinderCompanyTable,
  gapFinderTickerHistory: gapFinderTickerHistoryTable,
  gapFinderPeerGroup: gapFinderPeerGroupTable,
  gapFinderAnnualFinancial: gapFinderAnnualFinancialTable,
  gapFinderAnalystEstimate: gapFinderAnalystEstimateTable,
  gapFinderMarketShare: gapFinderMarketShareTable,
  gapFinderSentimentSnapshot: gapFinderSentimentSnapshotTable,
  gapFinderStudy: gapFinderStudyTable,
  gapFinderStudyRun: gapFinderStudyRunTable,
  gapFinderSpecialSituation: gapFinderSpecialSituationTable,
  gapFinderInvestmentIdea: gapFinderInvestmentIdeaTable,
  gapFinderDecision: gapFinderDecisionTable,
  gapFinderDecisionReview: gapFinderDecisionReviewTable,
  gapFinderWatchlistItem: gapFinderWatchlistItemTable,
  gapFinderPosition: gapFinderPositionTable,
  gapFinderPositionEvent: gapFinderPositionEventTable,
  gapFinderBacktestRun: gapFinderBacktestRunTable,
  gapFinderBacktestResult: gapFinderBacktestResultTable,
  gapFinderAiUsage: gapFinderAiUsageTable,
  gapFinderAiPrice: gapFinderAiPriceTable,
  gapFinderAiTaskConfig: gapFinderAiTaskConfigTable,
  gapFinderSourceRegistry: gapFinderSourceRegistryTable,
  gapFinderIngestionQuarantine: gapFinderIngestionQuarantineTable,
  gapFinderFxRate: gapFinderFxRateTable,
  gapFinderHistoricalPrice: gapFinderHistoricalPriceTable,
};

export const gapFinderRelations = defineRelations(gapFinderSchema, (r) => ({
  gapFinderCompany: {
    tickerHistory: r.many.gapFinderTickerHistory({
      from: r.gapFinderCompany.id,
      to: r.gapFinderTickerHistory.companyId,
    }),
  },
  gapFinderTickerHistory: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderTickerHistory.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderPeerGroup: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderPeerGroup.companyId,
      to: r.gapFinderCompany.id,
    }),
    peerCompany: r.one.gapFinderCompany({
      from: r.gapFinderPeerGroup.peerCompanyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderAnnualFinancial: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderAnnualFinancial.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderAnalystEstimate: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderAnalystEstimate.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderMarketShare: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderMarketShare.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderSentimentSnapshot: {},
  gapFinderStudy: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderStudy.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderStudyRun: {
    study: r.one.gapFinderStudy({
      from: r.gapFinderStudyRun.studyId,
      to: r.gapFinderStudy.id,
    }),
  },
  gapFinderSpecialSituation: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderSpecialSituation.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderInvestmentIdea: {},
  gapFinderDecision: {
    study: r.one.gapFinderStudy({
      from: r.gapFinderDecision.studyId,
      to: r.gapFinderStudy.id,
    }),
    company: r.one.gapFinderCompany({
      from: r.gapFinderDecision.companyId,
      to: r.gapFinderCompany.id,
    }),
    decisionReviews: r.many.gapFinderDecisionReview({
      from: r.gapFinderDecision.id,
      to: r.gapFinderDecisionReview.decisionId,
    }),
  },
  gapFinderDecisionReview: {
    decision: r.one.gapFinderDecision({
      from: r.gapFinderDecisionReview.decisionId,
      to: r.gapFinderDecision.id,
    }),
  },
  gapFinderWatchlistItem: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderWatchlistItem.companyId,
      to: r.gapFinderCompany.id,
    }),
    decision: r.one.gapFinderDecision({
      from: r.gapFinderWatchlistItem.decisionId,
      to: r.gapFinderDecision.id,
    }),
  },
  gapFinderPosition: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderPosition.companyId,
      to: r.gapFinderCompany.id,
    }),
    decision: r.one.gapFinderDecision({
      from: r.gapFinderPosition.decisionId,
      to: r.gapFinderDecision.id,
    }),
    positionEvents: r.many.gapFinderPositionEvent({
      from: r.gapFinderPosition.id,
      to: r.gapFinderPositionEvent.positionId,
    }),
  },
  gapFinderPositionEvent: {
    position: r.one.gapFinderPosition({
      from: r.gapFinderPositionEvent.positionId,
      to: r.gapFinderPosition.id,
    }),
  },
  gapFinderBacktestRun: {
    backtestResults: r.many.gapFinderBacktestResult({
      from: r.gapFinderBacktestRun.id,
      to: r.gapFinderBacktestResult.backtestRunId,
    }),
  },
  gapFinderBacktestResult: {
    backtestRun: r.one.gapFinderBacktestRun({
      from: r.gapFinderBacktestResult.backtestRunId,
      to: r.gapFinderBacktestRun.id,
    }),
    company: r.one.gapFinderCompany({
      from: r.gapFinderBacktestResult.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
  gapFinderAiUsage: {
    studyRun: r.one.gapFinderStudyRun({
      from: r.gapFinderAiUsage.studyRunId,
      to: r.gapFinderStudyRun.id,
    }),
  },
  gapFinderAiPrice: {},
  gapFinderAiTaskConfig: {},
  gapFinderSourceRegistry: {},
  gapFinderIngestionQuarantine: {},
  gapFinderFxRate: {},
  gapFinderHistoricalPrice: {
    company: r.one.gapFinderCompany({
      from: r.gapFinderHistoricalPrice.companyId,
      to: r.gapFinderCompany.id,
    }),
  },
}));
