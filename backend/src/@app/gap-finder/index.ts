import {
  GapFinderAiPriceHandlers,
  GapFinderAiPriceServices,
  GapFinderDrizzleAiPriceRepository,
} from './ai-price';
import {
  GapFinderAiTaskConfigHandlers,
  GapFinderAiTaskConfigServices,
  GapFinderDrizzleAiTaskConfigRepository,
} from './ai-task-config';
import {
  GapFinderAiUsageHandlers,
  GapFinderAiUsageServices,
  GapFinderDrizzleAiUsageRepository,
} from './ai-usage';
import {
  GapFinderAnalystEstimateHandlers,
  GapFinderAnalystEstimateServices,
  GapFinderDrizzleAnalystEstimateRepository,
} from './analyst-estimate';
import {
  GapFinderAnnualFinancialHandlers,
  GapFinderAnnualFinancialServices,
  GapFinderDrizzleAnnualFinancialRepository,
} from './annual-financial';
import {
  GapFinderBacktestResultHandlers,
  GapFinderBacktestResultServices,
  GapFinderDrizzleBacktestResultRepository,
} from './backtest-result';
import {
  GapFinderBacktestRunHandlers,
  GapFinderBacktestRunServices,
  GapFinderDrizzleBacktestRunRepository,
} from './backtest-run';
import {
  GapFinderCompanyHandlers,
  GapFinderCompanyServices,
  GapFinderDrizzleCompanyRepository,
} from './company';
import {
  GapFinderDecisionHandlers,
  GapFinderDecisionServices,
  GapFinderDrizzleDecisionRepository,
} from './decision';
import {
  GapFinderDecisionReviewHandlers,
  GapFinderDecisionReviewServices,
  GapFinderDrizzleDecisionReviewRepository,
} from './decision-review';
import {
  GapFinderDrizzleFxRateRepository,
  GapFinderFxRateHandlers,
  GapFinderFxRateServices,
} from './fx-rate';
import {
  GapFinderDrizzleHistoricalPriceRepository,
  GapFinderHistoricalPriceHandlers,
  GapFinderHistoricalPriceServices,
} from './historical-price';
import {
  GapFinderDrizzleIngestionQuarantineRepository,
  GapFinderIngestionQuarantineHandlers,
  GapFinderIngestionQuarantineServices,
} from './ingestion-quarantine';
import {
  GapFinderDrizzleInvestmentIdeaRepository,
  GapFinderInvestmentIdeaHandlers,
  GapFinderInvestmentIdeaServices,
} from './investment-idea';
import {
  GapFinderDrizzleMarketShareRepository,
  GapFinderMarketShareHandlers,
  GapFinderMarketShareServices,
} from './market-share';
import {
  GapFinderDrizzlePeerGroupRepository,
  GapFinderPeerGroupHandlers,
  GapFinderPeerGroupServices,
} from './peer-group';
import {
  GapFinderDrizzlePositionRepository,
  GapFinderPositionHandlers,
  GapFinderPositionServices,
} from './position';
import {
  GapFinderDrizzlePositionEventRepository,
  GapFinderPositionEventHandlers,
  GapFinderPositionEventServices,
} from './position-event';
import {
  GapFinderDrizzleSentimentSnapshotRepository,
  GapFinderSentimentSnapshotHandlers,
  GapFinderSentimentSnapshotServices,
} from './sentiment-snapshot';
import {
  GapFinderDrizzleSourceRegistryRepository,
  GapFinderSourceRegistryHandlers,
  GapFinderSourceRegistryServices,
} from './source-registry';
import {
  GapFinderDrizzleSpecialSituationRepository,
  GapFinderSpecialSituationHandlers,
  GapFinderSpecialSituationServices,
} from './special-situation';
import {
  GapFinderDrizzleStudyRepository,
  GapFinderStudyHandlers,
  GapFinderStudyServices,
} from './study';
import {
  GapFinderDrizzleStudyRunRepository,
  GapFinderStudyRunHandlers,
  GapFinderStudyRunServices,
} from './study-run';
import {
  GapFinderDrizzleTickerHistoryRepository,
  GapFinderTickerHistoryHandlers,
  GapFinderTickerHistoryServices,
} from './ticker-history';
import {
  GapFinderDrizzleWatchlistItemRepository,
  GapFinderWatchlistItemHandlers,
  GapFinderWatchlistItemServices,
} from './watchlist-item';

/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder
 */
export const GapFinderHandlers = [
  ...GapFinderCompanyHandlers,
  ...GapFinderTickerHistoryHandlers,
  ...GapFinderPeerGroupHandlers,
  ...GapFinderAnnualFinancialHandlers,
  ...GapFinderAnalystEstimateHandlers,
  ...GapFinderMarketShareHandlers,
  ...GapFinderSentimentSnapshotHandlers,
  ...GapFinderStudyHandlers,
  ...GapFinderStudyRunHandlers,
  ...GapFinderSpecialSituationHandlers,
  ...GapFinderInvestmentIdeaHandlers,
  ...GapFinderDecisionHandlers,
  ...GapFinderDecisionReviewHandlers,
  ...GapFinderWatchlistItemHandlers,
  ...GapFinderPositionHandlers,
  ...GapFinderPositionEventHandlers,
  ...GapFinderBacktestRunHandlers,
  ...GapFinderBacktestResultHandlers,
  ...GapFinderAiUsageHandlers,
  ...GapFinderAiPriceHandlers,
  ...GapFinderAiTaskConfigHandlers,
  ...GapFinderSourceRegistryHandlers,
  ...GapFinderIngestionQuarantineHandlers,
  ...GapFinderFxRateHandlers,
  ...GapFinderHistoricalPriceHandlers,
];
export const GapFinderServices = [
  ...GapFinderCompanyServices,
  ...GapFinderTickerHistoryServices,
  ...GapFinderPeerGroupServices,
  ...GapFinderAnnualFinancialServices,
  ...GapFinderAnalystEstimateServices,
  ...GapFinderMarketShareServices,
  ...GapFinderSentimentSnapshotServices,
  ...GapFinderStudyServices,
  ...GapFinderStudyRunServices,
  ...GapFinderSpecialSituationServices,
  ...GapFinderInvestmentIdeaServices,
  ...GapFinderDecisionServices,
  ...GapFinderDecisionReviewServices,
  ...GapFinderWatchlistItemServices,
  ...GapFinderPositionServices,
  ...GapFinderPositionEventServices,
  ...GapFinderBacktestRunServices,
  ...GapFinderBacktestResultServices,
  ...GapFinderAiUsageServices,
  ...GapFinderAiPriceServices,
  ...GapFinderAiTaskConfigServices,
  ...GapFinderSourceRegistryServices,
  ...GapFinderIngestionQuarantineServices,
  ...GapFinderFxRateServices,
  ...GapFinderHistoricalPriceServices,
];
export const GapFinderRepositories = [
  GapFinderDrizzleCompanyRepository,
  GapFinderDrizzleTickerHistoryRepository,
  GapFinderDrizzlePeerGroupRepository,
  GapFinderDrizzleAnnualFinancialRepository,
  GapFinderDrizzleAnalystEstimateRepository,
  GapFinderDrizzleMarketShareRepository,
  GapFinderDrizzleSentimentSnapshotRepository,
  GapFinderDrizzleStudyRepository,
  GapFinderDrizzleStudyRunRepository,
  GapFinderDrizzleSpecialSituationRepository,
  GapFinderDrizzleInvestmentIdeaRepository,
  GapFinderDrizzleDecisionRepository,
  GapFinderDrizzleDecisionReviewRepository,
  GapFinderDrizzleWatchlistItemRepository,
  GapFinderDrizzlePositionRepository,
  GapFinderDrizzlePositionEventRepository,
  GapFinderDrizzleBacktestRunRepository,
  GapFinderDrizzleBacktestResultRepository,
  GapFinderDrizzleAiUsageRepository,
  GapFinderDrizzleAiPriceRepository,
  GapFinderDrizzleAiTaskConfigRepository,
  GapFinderDrizzleSourceRegistryRepository,
  GapFinderDrizzleIngestionQuarantineRepository,
  GapFinderDrizzleFxRateRepository,
  GapFinderDrizzleHistoricalPriceRepository,
];
