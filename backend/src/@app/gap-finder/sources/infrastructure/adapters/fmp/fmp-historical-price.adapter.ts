import { CanonicalHistoricalPrice } from '@app/gap-finder/sources/domain';
import { Injectable } from '@nestjs/common';
import {
  CAPABILITY,
  Capability,
  HEALTH_STATUS,
  HealthStatus,
  HistoricalPriceProvider,
} from '../../ports';
import { FmpHttpClient } from './fmp-http.client';
import {
  FmpHistoricalMarketCapDto,
  FmpHistoricalPriceEodDto,
  mapFmpHistoricalPrices,
} from './mappers';

/**
 * FMP implementation of `HistoricalPriceProvider` (design D7 of add-gap-finder-historical-price):
 * a SEPARATE adapter class from `FmpAdapter` — same source id `fmp` and the same reused
 * `FmpHttpClient`, but its own focused capability list (`CAPABILITY.QUOTES`), mirroring how
 * `FredAdapter` is its own class even though it shares the resiliency pattern. Never touches the
 * database (D1): every call returns canonical rows built by the pure mapper in `mappers/`, fed by
 * TWO wire downloads (EOD price + market cap, both `/stable`, `?symbol=`) merged by date.
 */
@Injectable()
export class FmpHistoricalPriceAdapter implements HistoricalPriceProvider {
  readonly id = 'fmp';
  readonly capabilities: Capability[] = [CAPABILITY.QUOTES];

  constructor(private readonly client: FmpHttpClient) {}

  /**
   * Stays UNKNOWN by design (add-gap-finder-system-health, design D2): the healthcheck EXECUTOR
   * builds its `code → SourceAdapter` map from `FmpAdapter`/`FredAdapter` ONLY — this class shares
   * the `fmp` source id with `FmpAdapter`, which already probes it via `getProfile`. Wiring a
   * SECOND healthcheck for the same source id here would be redundant (double FMP budget for one
   * source's status) and is deliberately deferred, not forgotten.
   */
  async healthcheck(): Promise<HealthStatus> {
    return HEALTH_STATUS.UNKNOWN;
  }

  async getPriceSeries(
    ticker: string,
    from: string,
    to: string,
  ): Promise<CanonicalHistoricalPrice[]> {
    const params = { symbol: ticker, from, to };

    const [priceRows, marketCapRows] = await Promise.all([
      // `/historical-price-eod/full` — the bare `/historical-price-eod` path 404s on the real
      // /stable API (verified live 2026-07-06). `/full` returns OHLCV+; the mapper reads `close`.
      this.client.get<FmpHistoricalPriceEodDto[]>('/historical-price-eod/full', params, ticker),
      this.client.get<FmpHistoricalMarketCapDto[]>(
        '/historical-market-capitalization',
        params,
        ticker,
      ),
    ]);

    return mapFmpHistoricalPrices(priceRows, marketCapRows, this.id);
  }
}
