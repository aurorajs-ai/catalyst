import {
  AssetId,
  AssetProfile,
  CanonicalAnnualFinancials,
  CanonicalEstimateVintage,
} from '@app/gap-finder/sources/domain';
import { Injectable } from '@nestjs/common';
import {
  CAPABILITY,
  Capability,
  EstimatesProvider,
  FundamentalsProvider,
  HEALTH_STATUS,
  HealthStatus,
  PeersProvider,
  ProfileProvider,
} from '../../ports';
import { mapHealthcheckErrorToStatus } from '../map-healthcheck-error-to-status';
import { FmpHttpClient } from './fmp-http.client';
import {
  FmpAnalystEstimateDto,
  FmpBalanceSheetDto,
  FmpCashFlowDto,
  FmpIncomeStatementDto,
  FmpKeyMetricsDto,
  FmpProfileDto,
  FmpStockPeersDto,
  mapFmpAnnualFinancials,
  mapFmpEstimates,
  mapFmpPeers,
  mapFmpProfile,
} from './mappers';

const ANNUAL_LIMIT = 10;

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * FMP implementation of the 4 source ports FMP covers today (fundamentals/estimates/peers/
 * profile — HR-MODES-001, Solution mode). Never touches the database (D2): every method
 * returns canonical models built by the pure mappers in `mappers/`, fed by wire data fetched
 * through `FmpHttpClient`. Endpoints follow the FMP STABLE API: the ticker travels as the
 * `symbol` query parameter, never in the path (legacy /api/v3 is gone — see README).
 */
@Injectable()
export class FmpAdapter
  implements FundamentalsProvider, EstimatesProvider, PeersProvider, ProfileProvider
{
  readonly id = 'fmp';
  readonly capabilities: Capability[] = [
    CAPABILITY.FUNDAMENTALS,
    CAPABILITY.ESTIMATES,
    CAPABILITY.PEERS,
    CAPABILITY.PROFILE,
  ];

  constructor(private readonly client: FmpHttpClient) {}

  /**
   * FR-36 real healthcheck (design D1, add-gap-finder-system-health): a single cheap
   * `GET /profile?symbol=AAPL` — AAPL is a permanently liquid, always-present ticker, the SAME
   * call V2's live-ticker validation gate already makes. A well-formed response proves FMP's
   * authenticated route responds → HEALTHY. Latency is NOT measured here (that's the executor's
   * job, design D1 "Overlay de latencia") — this method only reports the taxonomy-based verdict.
   */
  async healthcheck(): Promise<HealthStatus> {
    try {
      await this.client.get<FmpProfileDto[]>('/profile', { symbol: 'AAPL' }, 'AAPL');
      return HEALTH_STATUS.HEALTHY;
    } catch (error) {
      return mapHealthcheckErrorToStatus(error);
    }
  }

  async getAnnualFinancials(
    assetId: AssetId,
    years: number,
    asOf?: Date,
  ): Promise<CanonicalAnnualFinancials[]> {
    const { ticker } = assetId;
    const params = { symbol: ticker, period: 'annual', limit: ANNUAL_LIMIT };

    const [incomeStatements, balanceSheets, cashFlows, keyMetrics] = await Promise.all([
      this.client.get<FmpIncomeStatementDto[]>('/income-statement', params, ticker),
      this.client.get<FmpBalanceSheetDto[]>('/balance-sheet-statement', params, ticker),
      this.client.get<FmpCashFlowDto[]>('/cash-flow-statement', params, ticker),
      this.client.get<FmpKeyMetricsDto[]>('/key-metrics', params, ticker),
    ]);

    const mapped = mapFmpAnnualFinancials(
      { incomeStatements, balanceSheets, cashFlows, keyMetrics },
      assetId,
      this.id,
    );

    const withinKnowledgeDate = asOf
      ? mapped.filter((row) => row.filingDate <= toIsoDate(asOf))
      : mapped;

    return withinKnowledgeDate.slice(0, years);
  }

  async getEstimates(assetId: AssetId): Promise<CanonicalEstimateVintage[]> {
    const raw = await this.client.get<FmpAnalystEstimateDto[]>(
      '/analyst-estimates',
      { symbol: assetId.ticker, period: 'annual', page: 0, limit: ANNUAL_LIMIT },
      assetId.ticker,
    );

    return mapFmpEstimates(raw, assetId, this.id, toIsoDate(new Date()));
  }

  async getPeers(assetId: AssetId): Promise<AssetId[]> {
    const raw = await this.client.get<FmpStockPeersDto[]>(
      '/stock-peers',
      { symbol: assetId.ticker },
      assetId.ticker,
    );

    return mapFmpPeers(raw);
  }

  async getProfile(assetId: AssetId): Promise<AssetProfile> {
    const raw = await this.client.get<FmpProfileDto[]>(
      '/profile',
      { symbol: assetId.ticker },
      assetId.ticker,
    );

    return mapFmpProfile(raw, assetId.ticker);
  }
}
