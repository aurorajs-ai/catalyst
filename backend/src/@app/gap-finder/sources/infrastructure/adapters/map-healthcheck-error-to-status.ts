import {
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { HEALTH_STATUS, HealthStatus } from '../ports';

/**
 * Maps a healthcheck probe's thrown error to a `HealthStatus` by the typed error taxonomy
 * (design D1, `add-gap-finder-system-health`). The CALLER decides HEALTHY (a well-formed
 * response never reaches this function). `SourceRateLimitedError` (the source responds but
 * throttles) and `SourceNotFoundError` over a known-good probe ticker/series (anomalous: the
 * source responds but doesn't return the expected data) both map to DEGRADED — the source is
 * reachable but behaving oddly, never DOWN (BR-GAPFINDER-027). Anything else
 * (`SourceDownError`, timeout, unexpected error) maps to DOWN. Never returns UNKNOWN: a probe
 * that ran and threw always has SOME verdict — UNKNOWN is reserved for a source that was never
 * probed at all (design D2, the executor's honest skip).
 */
export function mapHealthcheckErrorToStatus(error: unknown): HealthStatus {
  if (error instanceof SourceRateLimitedError) return HEALTH_STATUS.DEGRADED;
  if (error instanceof SourceNotFoundError) return HEALTH_STATUS.DEGRADED;
  return HEALTH_STATUS.DOWN;
}
