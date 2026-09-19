import { DynamicModule, Inject, Module, OnApplicationShutdown, Optional } from '@nestjs/common';
import type { Pool } from 'pg';

import { AURORA_REPORT } from './aurora-report.token.js';
import {
  CARDINALITY_GUARD_TOKEN,
  ExecuteReportService,
  SELECTION_VALIDATOR_TOKEN,
} from './execute-report.service.js';
import { checkCardinality } from './report-cardinality.guard.js';
import type { ReportCube } from './report-cube.types.js';
import { validateCubeRegistration } from './report-cube.validator.js';
import { reportDbPoolProvider } from './report-db-pool.provider.js';
import { REPORT_DB_POOL } from './report-db-pool.token.js';
import { ReportPreflightService } from './report-preflight.service.js';
import { ReportQueryBuilder } from './report-query.builder.js';
import { ReportRegistry } from './report-registry.js';
import { validateReportSelection } from './report-selection.validator.js';
import { ReportTenantScoper } from './report-tenant.scoper.js';
import { ClientMode } from './result-modes/client-mode.js';
import { ServerMode } from './result-modes/server-mode.js';

/**
 * NestJS module for the report engine framework primitive.
 *
 * Use the dynamic `forFeature(cubes)` factory — it co-locates `AURORA_REPORT`,
 * `ReportRegistry`, and `ExecuteReportService` in the SAME DI scope so the
 * registry receives the cubes correctly.
 *
 * Background: NestJS provider encapsulation means a provider in an IMPORTED
 * module (ReportRegistry) cannot see providers registered by the IMPORTING
 * module (AURORA_REPORT in ReportingModule). `forFeature` solves this by
 * placing both inside the same `ReportEngineModule` DI container.
 *
 * Exported providers:
 *   - `ReportRegistry`         — find cubes by key, list all.
 *   - `ExecuteReportService`   — full pipeline: resolve → validate → scope → execute.
 *   - `ReportPreflightService` — OnModuleInit boot check (read-only pool verification).
 *   - `AURORA_REPORT`          — the cubes array (so seeders in the consumer module
 *                                can still inject it directly).
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Module({})
export class ReportEngineModule implements OnApplicationShutdown {
  constructor(
    // @Optional: the bare (non-forFeature) module class carries no provider for
    // the token — only the DynamicModule returned by forFeature does.
    @Optional()
    @Inject(REPORT_DB_POOL)
    private readonly reportDbPool: Pool | undefined,
  ) {}

  /**
   * Ends the report pool on shutdown — without it, the pool's open sockets
   * keep the Node event loop alive after `app.close()`, hanging every Jest
   * e2e run ("Jest did not exit one second after the test run has
   * completed"). Mirrors `DrizzleConfigModule`'s teardown (core-back).
   */
  async onApplicationShutdown(): Promise<void> {
    if (this.reportDbPool && !this.reportDbPool.ended) {
      await this.reportDbPool.end();
    }
  }

  /**
   * Creates a dynamic NestJS module that registers the provided cubes inside
   * the engine's own DI scope — where `ReportRegistry` lives — so the registry
   * receives them correctly.
   *
   * @param cubes - The `ReportCube[]` to register. Each cube is validated via
   *   `validateCubeRegistration` before the module is created; an invalid cube
   *   throws synchronously at module-definition time (before DI resolves).
   */
  static forFeature(cubes: ReportCube[]): DynamicModule {
    for (const cube of cubes) {
      validateCubeRegistration(cube);
    }

    return {
      module: ReportEngineModule,
      providers: [
        { provide: AURORA_REPORT, useValue: cubes },
        reportDbPoolProvider,
        ReportRegistry,
        ReportQueryBuilder,
        ReportTenantScoper,
        // ClientMode's constructor takes an OPTIONAL config (cap) that is NOT a DI
        // dependency — register via factory so Nest does not try to resolve index [0].
        { provide: ClientMode, useFactory: () => new ClientMode() },
        ServerMode,
        {
          provide: SELECTION_VALIDATOR_TOKEN,
          useValue: { validateReportSelection },
        },
        {
          provide: CARDINALITY_GUARD_TOKEN,
          useValue: { checkCardinality },
        },
        ExecuteReportService,
        ReportPreflightService,
      ],
      exports: [ReportRegistry, ExecuteReportService, ReportPreflightService, AURORA_REPORT],
    };
  }
}
