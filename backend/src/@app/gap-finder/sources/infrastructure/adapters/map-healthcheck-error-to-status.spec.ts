import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain/errors';
import { HEALTH_STATUS } from '../ports';
import { mapHealthcheckErrorToStatus } from './map-healthcheck-error-to-status';

describe('mapHealthcheckErrorToStatus', () => {
  it('maps SourceRateLimitedError to DEGRADED (the source responds but throttles)', () => {
    expect(mapHealthcheckErrorToStatus(new SourceRateLimitedError('fmp'))).toBe(
      HEALTH_STATUS.DEGRADED,
    );
  });

  it('maps SourceNotFoundError over the known-good probe to DEGRADED (anomalous, not down)', () => {
    expect(mapHealthcheckErrorToStatus(new SourceNotFoundError('fmp', 'AAPL'))).toBe(
      HEALTH_STATUS.DEGRADED,
    );
  });

  it('maps SourceDownError to DOWN', () => {
    expect(mapHealthcheckErrorToStatus(new SourceDownError('fmp'))).toBe(HEALTH_STATUS.DOWN);
  });

  it('maps any unexpected/unrecognized error to DOWN (never fabricates HEALTHY/UNKNOWN)', () => {
    expect(mapHealthcheckErrorToStatus(new Error('socket hang up'))).toBe(HEALTH_STATUS.DOWN);
    expect(mapHealthcheckErrorToStatus('not even an Error')).toBe(HEALTH_STATUS.DOWN);
  });
});
