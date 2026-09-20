import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { APP_VERSION } from './app-version.provider.js';

export interface HealthStatus {
  status: 'ok';
  version: string;
  timestamp: string;
}

/**
 * Exposes `GET /health` (resolved as `GET /api/health` with the global `api` prefix).
 * Public: no @Auth decorator, no authentication guard.
 * Rate-limited: 30 requests per 60 seconds via @nestjs/throttler.
 * ThrottlerModule is a global singleton (@Global); @Throttle({ default: { limit: 30, ttl: 60_000 } })
 * on getStatus is the route-level config that wins over the global default and enforces the limit.
 * The ThrottlerModule import in HealthModule provides the forRoot config for this route.
 */
@Controller('health')
@UseGuards(ThrottlerGuard)
export class HealthController {
  constructor(@Inject(APP_VERSION) private readonly version: string) {}

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  getStatus(): HealthStatus {
    return {
      status: 'ok',
      version: this.version,
      timestamp: new Date().toISOString(),
    };
  }
}
