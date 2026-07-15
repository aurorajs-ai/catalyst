import { GapFinderSourceRegistryHealthEnum } from '@api/graphql';
import {
  GapFinderGetSourceRegistriesHandler,
  GapFinderUpdateSourceRegistryByIdHandler,
} from '@app/gap-finder/source-registry';
import {
  FmpAdapter,
  FredAdapter,
  HEALTH_STATUS,
  HealthStatus,
  SourceAdapter,
} from '@app/gap-finder/sources';
import { Injectable, Logger } from '@nestjs/common';

/**
 * Overlay threshold (design D1, add-gap-finder-system-health): a probe that came back HEALTHY but
 * took longer than this is downgraded to DEGRADED by the EXECUTOR (not the adapter — latency is a
 * transversal, temporal dimension the adapter's error taxonomy doesn't know about). 2s is a
 * generous ceiling over the ~<500ms p95 a single financial-API GET normally takes; the HTTP
 * client's own timeout, if it fires, already surfaces as `SourceDownError` → DOWN, never as a
 * slow-but-HEALTHY probe.
 */
export const DEGRADED_LATENCY_MS = 2000;

export interface SourceHealthcheckRunResult {
  probed: number;
  healthy: number;
  degraded: number;
  down: number;
  skippedNoAdapter: number;
}

/**
 * FR-36 healthcheck executor (design D2, add-gap-finder-system-health): iterates `isActive`
 * `source_registry` rows, resolves the adapter by `code` from the map built out of the injected
 * `FmpAdapter`/`FredAdapter` singletons, times `adapter.healthcheck()`, applies the latency
 * overlay (D1), and writes `health`/`lastHealthcheck`/`lastLatencyMs` via the generated update
 * handler (keeps `@ApplySchema` + auditing). Kept separate from the `@Cron`-decorated scheduler
 * so it stays unit-testable without the ts-jest/ESM decorator limitation (project convention,
 * calque `GapFinderSurveillanceService`) — also reused AS-IS by the on-demand
 * `gapFinderRefreshSourceHealth` mutation (design D2).
 *
 * Honesty invariants (BR-GAPFINDER-027): a source with NO registered adapter (e.g. a future
 * `marketaux` row) is skipped WITHOUT any write — its `health` stays whatever it already was
 * (UNKNOWN if never probed). Inactive rows are never even fetched (an admin's `isActive=false`
 * is a decision, not a measurement, and must not be overwritten by a probe that never ran).
 * `lastLatencyMs` is persisted ONLY for HEALTHY/DEGRADED (a real round-trip happened); `null` for
 * DOWN (nothing sane to measure).
 */
@Injectable()
export class GapFinderSourceHealthcheckService {
  private readonly logger = new Logger(GapFinderSourceHealthcheckService.name);
  private readonly adaptersByCode: ReadonlyMap<string, SourceAdapter>;

  constructor(
    private readonly getSourceRegistriesHandler: GapFinderGetSourceRegistriesHandler,
    private readonly updateSourceRegistryByIdHandler: GapFinderUpdateSourceRegistryByIdHandler,
    private readonly fmpAdapter: FmpAdapter,
    private readonly fredAdapter: FredAdapter,
  ) {
    this.adaptersByCode = new Map<string, SourceAdapter>([
      [this.fmpAdapter.id, this.fmpAdapter],
      [this.fredAdapter.id, this.fredAdapter],
    ]);
  }

  async run(): Promise<SourceHealthcheckRunResult> {
    const activeSources = await this.getSourceRegistriesHandler.main({
      where: { isActive: { eq: true } },
    });

    const result: SourceHealthcheckRunResult = {
      probed: 0,
      healthy: 0,
      degraded: 0,
      down: 0,
      skippedNoAdapter: 0,
    };

    for (const source of activeSources) {
      const adapter = this.adaptersByCode.get(source.code);

      if (!adapter) {
        result.skippedNoAdapter += 1;
        this.logger.debug(
          `Gap-finder source healthcheck: no adapter registered for code "${source.code}" — honest skip (no write).`,
        );
        continue;
      }

      const status = await this.probe(adapter, source.code);

      const persistedLatencyMs =
        status.final === HEALTH_STATUS.HEALTHY || status.final === HEALTH_STATUS.DEGRADED
          ? status.latencyMs
          : null;

      await this.updateSourceRegistryByIdHandler.main({
        id: source.id,
        health: GapFinderSourceRegistryHealthEnum[status.final],
        lastHealthcheck: new Date().toISOString(),
        lastLatencyMs: persistedLatencyMs,
      });

      result.probed += 1;
      if (status.final === HEALTH_STATUS.HEALTHY) result.healthy += 1;
      else if (status.final === HEALTH_STATUS.DEGRADED) result.degraded += 1;
      else result.down += 1;
    }

    return result;
  }

  private async probe(
    adapter: SourceAdapter,
    code: string,
  ): Promise<{ final: HealthStatus; latencyMs: number }> {
    const startedAt = Date.now();
    let status: HealthStatus;

    try {
      status = await adapter.healthcheck();
    } catch (error) {
      status = HEALTH_STATUS.DOWN;
      this.logger.warn(
        `Gap-finder source healthcheck: adapter "${code}" threw unexpectedly (treated as DOWN): ${String(error)}`,
      );
    }

    const latencyMs = Date.now() - startedAt;

    // Overlay (design D1): a HEALTHY probe slower than the threshold is downgraded — the
    // adapter never sees this, it's a purely temporal, cross-source concern.
    const final =
      status === HEALTH_STATUS.HEALTHY && latencyMs > DEGRADED_LATENCY_MS
        ? HEALTH_STATUS.DEGRADED
        : status;

    return { final, latencyMs };
  }
}
