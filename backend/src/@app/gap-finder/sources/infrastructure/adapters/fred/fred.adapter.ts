import { CanonicalFxRate } from '@app/gap-finder/sources/domain';
import { SourceNotFoundError } from '@app/gap-finder/sources/domain/errors';
import { Injectable } from '@nestjs/common';
import { CAPABILITY, Capability, FxRateProvider, HEALTH_STATUS, HealthStatus } from '../../ports';
import { mapHealthcheckErrorToStatus } from '../map-healthcheck-error-to-status';
import { FredHttpClient } from './fred-http.client';
import { FredObservationsResponseDto, mapFredFxObservations, resolveFredSeries } from './mappers';

const OBSERVATIONS_LOOKBACK_LIMIT = 10;

/**
 * FRED implementation of the single port it covers (FX only — `CAPABILITY.MACRO_SERIES`,
 * proposal §"FRED entra EXCLUSIVAMENTE como proveedor de tipos de cambio"). Never touches the
 * database (D2): returns a canonical model built by the pure mapper in `mappers/`, fed by wire
 * data fetched through `FredHttpClient`. FRED's `DEX*` series are all quoted against USD, so this
 * adapter serves `quote === 'USD'` exclusively — a documented limitation, not a bug (Fase 2b's
 * `COMPARISON_CURRENCY` defaults to USD; cross-rate triangulation via USD is out of scope here).
 */
@Injectable()
export class FredAdapter implements FxRateProvider {
  readonly id = 'fred';
  readonly capabilities: Capability[] = [CAPABILITY.MACRO_SERIES];

  constructor(private readonly client: FredHttpClient) {}

  /**
   * FR-36 real healthcheck (design D1, add-gap-finder-system-health): probes `getFxRate('EUR',
   * 'USD', today)` — one `DEXUSEU` observation. EUR/USD is FRED's most-published FX series; a
   * recent observation proves FRED responds. Latency is NOT measured here (the executor's job,
   * design D1 "Overlay de latencia") — this method only reports the taxonomy-based verdict.
   */
  async healthcheck(): Promise<HealthStatus> {
    try {
      await this.getFxRate('EUR', 'USD', new Date().toISOString().slice(0, 10));
      return HEALTH_STATUS.HEALTHY;
    } catch (error) {
      return mapHealthcheckErrorToStatus(error);
    }
  }

  async getFxRate(base: string, quote: string, date: string): Promise<CanonicalFxRate> {
    const normalizedBase = base.trim().toUpperCase();
    const normalizedQuote = quote.trim().toUpperCase();
    const pairLabel = `${normalizedBase}/${normalizedQuote}`;

    if (normalizedQuote !== 'USD') {
      throw new SourceNotFoundError(this.id, pairLabel);
    }

    const seriesDefinition = resolveFredSeries(normalizedBase);

    if (!seriesDefinition) {
      throw new SourceNotFoundError(this.id, pairLabel);
    }

    const response = await this.client.get<FredObservationsResponseDto>(
      '/series/observations',
      {
        series_id: seriesDefinition.seriesId,
        observation_end: date,
        sort_order: 'desc',
        limit: OBSERVATIONS_LOOKBACK_LIMIT,
      },
      pairLabel,
    );

    return mapFredFxObservations(
      response.observations,
      normalizedBase,
      normalizedQuote,
      seriesDefinition.direction,
      date,
    );
  }
}
