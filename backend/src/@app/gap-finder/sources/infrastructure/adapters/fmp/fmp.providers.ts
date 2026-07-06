import { Provider } from '@nestjs/common';
import {
  GAP_FINDER_ESTIMATES_PROVIDER,
  GAP_FINDER_FUNDAMENTALS_PROVIDER,
  GAP_FINDER_HISTORICAL_PRICE_PROVIDER,
  GAP_FINDER_PEERS_PROVIDER,
  GAP_FINDER_PROFILE_PROVIDER,
} from '../../ports';
import { FmpHistoricalPriceAdapter } from './fmp-historical-price.adapter';
import { FmpHttpClient } from './fmp-http.client';
import { FmpAdapter } from './fmp.adapter';

/**
 * Binds the 4 port tokens `FmpAdapter` implements to its singleton instance (`useExisting`,
 * not `useClass` — one FmpAdapter instance serves all 4 tokens), plus the separate
 * `FmpHistoricalPriceAdapter` singleton for `GAP_FINDER_HISTORICAL_PRICE_PROVIDER` (design D7 of
 * add-gap-finder-historical-price — its own class, same reused `FmpHttpClient`). Spread into the
 * generated `gap-finder.module.ts` under its "MANUALLY MAINTAINED" comment (sap-integration
 * pattern).
 */
export const FmpProviders: Provider[] = [
  FmpHttpClient,
  FmpAdapter,
  FmpHistoricalPriceAdapter,
  { provide: GAP_FINDER_FUNDAMENTALS_PROVIDER, useExisting: FmpAdapter },
  { provide: GAP_FINDER_ESTIMATES_PROVIDER, useExisting: FmpAdapter },
  { provide: GAP_FINDER_PEERS_PROVIDER, useExisting: FmpAdapter },
  { provide: GAP_FINDER_PROFILE_PROVIDER, useExisting: FmpAdapter },
  { provide: GAP_FINDER_HISTORICAL_PRICE_PROVIDER, useExisting: FmpHistoricalPriceAdapter },
];
