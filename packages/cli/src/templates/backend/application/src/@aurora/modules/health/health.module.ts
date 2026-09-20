import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { appVersionProvider } from './app-version.provider.js';
import { HealthController } from './health.controller.js';

/**
 * Self-contained health module. Exposes `GET /api/health` (global `api` prefix applied by main.ts).
 * - No dependency on any @app/<bc> module.
 * - ThrottlerModule from @nestjs/throttler is decorated @Global(), so this local forRoot
 *   registration coexists with (and may be overridden by) any application-level ThrottlerModule.
 *   The per-route @Throttle({ default: { limit: 30, ttl: 60_000 } }) on HealthController's
 *   getStatus handler is what actually enforces the 30 req / 60 s limit: route-level config
 *   wins over the global default.
 */
@Module({
  imports: [ThrottlerModule.forRoot([{ name: 'default', limit: 30, ttl: 60_000 }])],
  controllers: [HealthController],
  providers: [appVersionProvider],
})
export class HealthModule {}
