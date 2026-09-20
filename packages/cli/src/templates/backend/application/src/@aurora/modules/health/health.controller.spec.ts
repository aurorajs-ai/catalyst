import { ThrottlerGuard } from '@nestjs/throttler';
import { HealthController } from './health.controller.js';

// @nestjs/throttler v6 stores metadata under string constants (not exported from the package
// index). We read from the constants file directly to avoid coupling to implementation details.
const THROTTLER_LIMIT = 'THROTTLER:LIMIT';
const THROTTLER_TTL = 'THROTTLER:TTL';

/**
 * Unit test: verifies @Throttle metadata and @UseGuards(ThrottlerGuard) are applied
 * to the HealthController.
 *
 * A true 429 e2e throttle test is impractical in CI (would require 31 real HTTP requests
 * and a real ThrottlerStorage). Per the catalyst-backend-testing skill guidance, this test
 * asserts the metadata declarations that drive the throttler at runtime.
 */
describe('HealthController — throttle metadata', () => {
  it('has ThrottlerGuard in __guards__ metadata on the class', () => {
    // NestJS @UseGuards() stores guard constructors under the GUARDS_METADATA key.
    const guards: unknown[] = Reflect.getMetadata('__guards__', HealthController) ?? [];
    expect(guards).toContain(ThrottlerGuard);
  });

  it('has @Throttle metadata keys on the getStatus method', () => {
    const metadataKeys: unknown[] = Reflect.getMetadataKeys(HealthController.prototype.getStatus);
    const hasThrottlerMetadata = metadataKeys.some(
      (key) => typeof key === 'string' && key.startsWith('THROTTLER:'),
    );
    expect(hasThrottlerMetadata).toBe(true);
  });

  it('has @Throttle "default" with limit=30 on the getStatus method', () => {
    // @nestjs/throttler v6 stores each named throttle as THROTTLER:LIMIT<name> = value.
    const limitMeta: number | undefined = Reflect.getMetadata(
      `${THROTTLER_LIMIT}default`,
      HealthController.prototype.getStatus,
    );

    expect(limitMeta).toBe(30);
  });

  it('has @Throttle "default" with ttl=60_000 on the getStatus method', () => {
    const ttlMeta: number | undefined = Reflect.getMetadata(
      `${THROTTLER_TTL}default`,
      HealthController.prototype.getStatus,
    );

    expect(ttlMeta).toBe(60_000);
  });
});
