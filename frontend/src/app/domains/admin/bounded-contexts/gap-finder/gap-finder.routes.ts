/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder
 */
import type { Routes } from '@angular/router';
import {
  aiPriceDetailResolver,
  aiPriceListResolver,
  aiPriceNewResolver,
} from './ai-price/data-access/ai-price.resolvers';
import {
  aiTaskConfigDetailResolver,
  aiTaskConfigListResolver,
  aiTaskConfigNewResolver,
} from './ai-task-config/data-access/ai-task-config.resolvers';
import {
  aiUsageDetailResolver,
  aiUsageListResolver,
  aiUsageNewResolver,
} from './ai-usage/data-access/ai-usage.resolvers';
import {
  analystEstimateDetailResolver,
  analystEstimateListResolver,
  analystEstimateNewResolver,
} from './analyst-estimate/data-access/analyst-estimate.resolvers';
import {
  annualFinancialDetailResolver,
  annualFinancialListResolver,
  annualFinancialNewResolver,
} from './annual-financial/data-access/annual-financial.resolvers';
import { backtestResultListResolver } from './backtest-result/data-access/backtest-result.resolvers';
import {
  backtestRunDetailResolver,
  backtestRunListResolver,
  backtestRunNewResolver,
} from './backtest-run/data-access/backtest-run.resolvers';
import {
  companyDetailResolver,
  companyListResolver,
  companyNewResolver,
} from './company/data-access/company.resolvers';
import { decisionReviewListResolver } from './decision-review/data-access/decision-review.resolvers';
import {
  decisionDetailResolver,
  decisionListResolver,
  decisionNewResolver,
} from './decision/data-access/decision.resolvers';
import {
  ingestionQuarantineDetailResolver,
  ingestionQuarantineListResolver,
  ingestionQuarantineNewResolver,
} from './ingestion-quarantine/data-access/ingestion-quarantine.resolvers';
import {
  investmentIdeaDetailResolver,
  investmentIdeaListResolver,
  investmentIdeaNewResolver,
} from './investment-idea/data-access/investment-idea.resolvers';
import {
  marketShareDetailResolver,
  marketShareListResolver,
  marketShareNewResolver,
} from './market-share/data-access/market-share.resolvers';
import {
  peerGroupDetailResolver,
  peerGroupListResolver,
  peerGroupNewResolver,
} from './peer-group/data-access/peer-group.resolvers';
import { positionEventListResolver } from './position-event/data-access/position-event.resolvers';
import {
  positionDetailResolver,
  positionListResolver,
  positionNewResolver,
} from './position/data-access/position.resolvers';
import {
  sentimentSnapshotDetailResolver,
  sentimentSnapshotListResolver,
  sentimentSnapshotNewResolver,
} from './sentiment-snapshot/data-access/sentiment-snapshot.resolvers';
import {
  sourceRegistryDetailResolver,
  sourceRegistryListResolver,
  sourceRegistryNewResolver,
} from './source-registry/data-access/source-registry.resolvers';
import {
  specialSituationDetailResolver,
  specialSituationListResolver,
  specialSituationNewResolver,
} from './special-situation/data-access/special-situation.resolvers';
import {
  studyRunDetailResolver,
  studyRunListResolver,
  studyRunNewResolver,
} from './study-run/data-access/study-run.resolvers';
import {
  studyDetailResolver,
  studyListResolver,
  studyNewResolver,
} from './study/data-access/study.resolvers';
import { tickerHistoryListResolver } from './ticker-history/data-access/ticker-history.resolvers';
import {
  watchlistItemDetailResolver,
  watchlistItemListResolver,
  watchlistItemNewResolver,
} from './watchlist-item/data-access/watchlist-item.resolvers';

export const gapFinderRoutes: Routes = [
  {
    // detailMode: dialog — el alta/edición ocurre en diálogo dentro del list;
    // no hay rutas new/edit propias (el detail component no se emite en este modo)
    path: 'ticker-history',
    loadComponent: () => import('./ticker-history/features/ticker-history-list.component'),
    resolve: { pagination: tickerHistoryListResolver },
  },
  {
    path: 'company',
    loadComponent: () => import('./company/features/company-list.component'),
    resolve: { pagination: companyListResolver },
  },
  {
    path: 'company/new',
    loadComponent: () => import('./company/features/company-detail.component'),
    data: { mode: 'new' },
    resolve: { init: companyNewResolver },
  },
  {
    path: 'company/edit/:id',
    loadComponent: () => import('./company/features/company-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: companyDetailResolver },
  },
  {
    path: 'peer-group',
    loadComponent: () => import('./peer-group/features/peer-group-list.component'),
    resolve: { pagination: peerGroupListResolver },
  },
  {
    path: 'peer-group/new',
    loadComponent: () => import('./peer-group/features/peer-group-detail.component'),
    data: { mode: 'new' },
    resolve: { init: peerGroupNewResolver },
  },
  {
    path: 'peer-group/edit/:id',
    loadComponent: () => import('./peer-group/features/peer-group-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: peerGroupDetailResolver },
  },
  {
    path: 'annual-financial',
    loadComponent: () => import('./annual-financial/features/annual-financial-list.component'),
    resolve: { pagination: annualFinancialListResolver },
  },
  {
    path: 'annual-financial/new',
    loadComponent: () => import('./annual-financial/features/annual-financial-detail.component'),
    data: { mode: 'new' },
    resolve: { init: annualFinancialNewResolver },
  },
  {
    path: 'annual-financial/edit/:id',
    loadComponent: () => import('./annual-financial/features/annual-financial-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: annualFinancialDetailResolver },
  },
  {
    path: 'market-share',
    loadComponent: () => import('./market-share/features/market-share-list.component'),
    resolve: { pagination: marketShareListResolver },
  },
  {
    path: 'market-share/new',
    loadComponent: () => import('./market-share/features/market-share-detail.component'),
    data: { mode: 'new' },
    resolve: { init: marketShareNewResolver },
  },
  {
    path: 'market-share/edit/:id',
    loadComponent: () => import('./market-share/features/market-share-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: marketShareDetailResolver },
  },
  {
    path: 'analyst-estimate',
    loadComponent: () => import('./analyst-estimate/features/analyst-estimate-list.component'),
    resolve: { pagination: analystEstimateListResolver },
  },
  {
    path: 'analyst-estimate/new',
    loadComponent: () => import('./analyst-estimate/features/analyst-estimate-detail.component'),
    data: { mode: 'new' },
    resolve: { init: analystEstimateNewResolver },
  },
  {
    path: 'analyst-estimate/edit/:id',
    loadComponent: () => import('./analyst-estimate/features/analyst-estimate-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: analystEstimateDetailResolver },
  },
  {
    path: 'sentiment-snapshot',
    loadComponent: () => import('./sentiment-snapshot/features/sentiment-snapshot-list.component'),
    resolve: { pagination: sentimentSnapshotListResolver },
  },
  {
    path: 'sentiment-snapshot/new',
    loadComponent: () =>
      import('./sentiment-snapshot/features/sentiment-snapshot-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sentimentSnapshotNewResolver },
  },
  {
    path: 'sentiment-snapshot/edit/:id',
    loadComponent: () =>
      import('./sentiment-snapshot/features/sentiment-snapshot-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sentimentSnapshotDetailResolver },
  },
  {
    path: 'study',
    loadComponent: () => import('./study/features/study-list.component'),
    resolve: { pagination: studyListResolver },
  },
  {
    path: 'study/new',
    loadComponent: () => import('./study/features/study-detail.component'),
    data: { mode: 'new' },
    resolve: { init: studyNewResolver },
  },
  {
    path: 'study/edit/:id',
    loadComponent: () => import('./study/features/study-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: studyDetailResolver },
  },
  {
    path: 'study-run',
    loadComponent: () => import('./study-run/features/study-run-list.component'),
    resolve: { pagination: studyRunListResolver },
  },
  {
    path: 'study-run/new',
    loadComponent: () => import('./study-run/features/study-run-detail.component'),
    data: { mode: 'new' },
    resolve: { init: studyRunNewResolver },
  },
  {
    path: 'study-run/edit/:id',
    loadComponent: () => import('./study-run/features/study-run-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: studyRunDetailResolver },
  },
  {
    path: 'special-situation',
    loadComponent: () => import('./special-situation/features/special-situation-list.component'),
    resolve: { pagination: specialSituationListResolver },
  },
  {
    path: 'special-situation/new',
    loadComponent: () => import('./special-situation/features/special-situation-detail.component'),
    data: { mode: 'new' },
    resolve: { init: specialSituationNewResolver },
  },
  {
    path: 'special-situation/edit/:id',
    loadComponent: () => import('./special-situation/features/special-situation-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: specialSituationDetailResolver },
  },
  {
    path: 'investment-idea',
    loadComponent: () => import('./investment-idea/features/investment-idea-list.component'),
    resolve: { pagination: investmentIdeaListResolver },
  },
  {
    path: 'investment-idea/new',
    loadComponent: () => import('./investment-idea/features/investment-idea-detail.component'),
    data: { mode: 'new' },
    resolve: { init: investmentIdeaNewResolver },
  },
  {
    path: 'investment-idea/edit/:id',
    loadComponent: () => import('./investment-idea/features/investment-idea-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: investmentIdeaDetailResolver },
  },
  {
    path: 'decision-review',
    loadComponent: () => import('./decision-review/features/decision-review-list.component'),
    resolve: { pagination: decisionReviewListResolver },
  },
  {
    path: 'position-event',
    loadComponent: () => import('./position-event/features/position-event-list.component'),
    resolve: { pagination: positionEventListResolver },
  },
  {
    path: 'decision',
    loadComponent: () => import('./decision/features/decision-list.component'),
    resolve: { pagination: decisionListResolver },
  },
  {
    path: 'decision/new',
    loadComponent: () => import('./decision/features/decision-detail.component'),
    data: { mode: 'new' },
    resolve: { init: decisionNewResolver },
  },
  {
    path: 'decision/edit/:id',
    loadComponent: () => import('./decision/features/decision-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: decisionDetailResolver },
  },
  {
    path: 'watchlist-item',
    loadComponent: () => import('./watchlist-item/features/watchlist-item-list.component'),
    resolve: { pagination: watchlistItemListResolver },
  },
  {
    path: 'watchlist-item/new',
    loadComponent: () => import('./watchlist-item/features/watchlist-item-detail.component'),
    data: { mode: 'new' },
    resolve: { init: watchlistItemNewResolver },
  },
  {
    path: 'watchlist-item/edit/:id',
    loadComponent: () => import('./watchlist-item/features/watchlist-item-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: watchlistItemDetailResolver },
  },
  {
    path: 'position',
    loadComponent: () => import('./position/features/position-list.component'),
    resolve: { pagination: positionListResolver },
  },
  {
    path: 'position/new',
    loadComponent: () => import('./position/features/position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: positionNewResolver },
  },
  {
    path: 'position/edit/:id',
    loadComponent: () => import('./position/features/position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: positionDetailResolver },
  },
  {
    path: 'backtest-result',
    loadComponent: () => import('./backtest-result/features/backtest-result-list.component'),
    resolve: { pagination: backtestResultListResolver },
  },
  {
    path: 'backtest-run',
    loadComponent: () => import('./backtest-run/features/backtest-run-list.component'),
    resolve: { pagination: backtestRunListResolver },
  },
  {
    path: 'backtest-run/new',
    loadComponent: () => import('./backtest-run/features/backtest-run-detail.component'),
    data: { mode: 'new' },
    resolve: { init: backtestRunNewResolver },
  },
  {
    path: 'backtest-run/edit/:id',
    loadComponent: () => import('./backtest-run/features/backtest-run-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: backtestRunDetailResolver },
  },
  {
    path: 'ai-usage',
    loadComponent: () => import('./ai-usage/features/ai-usage-list.component'),
    resolve: { pagination: aiUsageListResolver },
  },
  {
    path: 'ai-usage/new',
    loadComponent: () => import('./ai-usage/features/ai-usage-detail.component'),
    data: { mode: 'new' },
    resolve: { init: aiUsageNewResolver },
  },
  {
    path: 'ai-usage/edit/:id',
    loadComponent: () => import('./ai-usage/features/ai-usage-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: aiUsageDetailResolver },
  },
  {
    path: 'ai-price',
    loadComponent: () => import('./ai-price/features/ai-price-list.component'),
    resolve: { pagination: aiPriceListResolver },
  },
  {
    path: 'ai-price/new',
    loadComponent: () => import('./ai-price/features/ai-price-detail.component'),
    data: { mode: 'new' },
    resolve: { init: aiPriceNewResolver },
  },
  {
    path: 'ai-price/edit/:id',
    loadComponent: () => import('./ai-price/features/ai-price-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: aiPriceDetailResolver },
  },
  {
    path: 'ai-task-config',
    loadComponent: () => import('./ai-task-config/features/ai-task-config-list.component'),
    resolve: { pagination: aiTaskConfigListResolver },
  },
  {
    path: 'ai-task-config/new',
    loadComponent: () => import('./ai-task-config/features/ai-task-config-detail.component'),
    data: { mode: 'new' },
    resolve: { init: aiTaskConfigNewResolver },
  },
  {
    path: 'ai-task-config/edit/:id',
    loadComponent: () => import('./ai-task-config/features/ai-task-config-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: aiTaskConfigDetailResolver },
  },
  {
    path: 'source-registry',
    loadComponent: () => import('./source-registry/features/source-registry-list.component'),
    resolve: { pagination: sourceRegistryListResolver },
  },
  {
    path: 'source-registry/new',
    loadComponent: () => import('./source-registry/features/source-registry-detail.component'),
    data: { mode: 'new' },
    resolve: { init: sourceRegistryNewResolver },
  },
  {
    path: 'source-registry/edit/:id',
    loadComponent: () => import('./source-registry/features/source-registry-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: sourceRegistryDetailResolver },
  },
  {
    path: 'ingestion-quarantine',
    loadComponent: () =>
      import('./ingestion-quarantine/features/ingestion-quarantine-list.component'),
    resolve: { pagination: ingestionQuarantineListResolver },
  },
  {
    path: 'ingestion-quarantine/new',
    loadComponent: () =>
      import('./ingestion-quarantine/features/ingestion-quarantine-detail.component'),
    data: { mode: 'new' },
    resolve: { init: ingestionQuarantineNewResolver },
  },
  {
    path: 'ingestion-quarantine/edit/:id',
    loadComponent: () =>
      import('./ingestion-quarantine/features/ingestion-quarantine-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: ingestionQuarantineDetailResolver },
  },
];
