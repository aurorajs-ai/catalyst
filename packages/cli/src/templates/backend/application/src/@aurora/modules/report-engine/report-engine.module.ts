import { DynamicModule, Inject, Module, OnApplicationShutdown, Optional } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import type { Pool } from 'pg';

import {
  CARDINALITY_GUARD_TOKEN,
  ExecuteReportService,
  SELECTION_VALIDATOR_TOKEN,
} from './execute-report.service.js';
import { checkCardinality } from './report-cardinality.guard.js';
import { ReportCubeContribution } from './report-cube-contribution.js';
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
 * NestJS module for the report engine framework primitive (design D13).
 *
 * `forRoot()` is imported ONCE, by `backend/src/@api/reporting/reporting.module.ts`. It owns
 * the single `ReportRegistry`, `ExecuteReportService`, the read-only pool and its preflight.
 * It imports `DiscoveryModule` — required by `ReportRegistry.onModuleInit`, which collects
 * every `ReportCubeContribution` across the whole application graph.
 *
 * `forFeature(cubes)` is imported by EACH bounded context that owns cubes, in that BC's own
 * `@api` module (e.g. `@api/iam/iam.module.ts`). It validates every cube synchronously (fail
 * fast at module-definition time) and provides ONLY a `ReportCubeContribution` — no registry,
 * no execution service, no pool. It has no DI relationship with `forRoot()`'s module: the
 * registry finds it via discovery, not via NestJS provider encapsulation.
 *
 * A cube that no module contributes with `forFeature` is simply not registered.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api. No `@Global()` (project convention:
 * only `BridgesModule` is global) — nothing needs the registry outside the module that
 * imports `forRoot()`.
 */
@Module({})
export class ReportEngineModule implements OnApplicationShutdown {
  constructor(
    // @Optional: only the forRoot()-created module instance carries a provider for this
    // token — a forFeature()-only instance has no pool of its own.
    @Optional()
    @Inject(REPORT_DB_POOL)
    private readonly reportDbPool: Pool | undefined,
  ) {}

  /**
   * Ends the report pool on shutdown — without it, the pool's open sockets
   * keep the Node event loop alive after `app.close()`, hanging every e2e run.
   * Mirrors `DrizzleConfigModule`'s teardown (core-back).
   */
  async onApplicationShutdown(): Promise<void> {
    if (this.reportDbPool && !this.reportDbPool.ended) {
      await this.reportDbPool.end();
    }
  }

  /**
   * Imported ONCE, by the reporting `@api` module. Owns the registry, execution service,
   * read-only pool and its boot preflight.
   */
  static forRoot(): DynamicModule {
    return {
      module: ReportEngineModule,
      imports: [DiscoveryModule],
      providers: [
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
      exports: [ReportRegistry, ExecuteReportService, ReportPreflightService],
    };
  }

  /**
   * Imported by each BC's own `@api` module to contribute its cubes.
   *
   * @param cubes - The `ReportCube[]` this BC owns. Each cube is validated via
   *   `validateCubeRegistration` before the module is created; an invalid cube
   *   throws synchronously at module-definition time (before DI resolves).
   */
  static forFeature(cubes: ReportCube[]): DynamicModule {
    for (const cube of cubes) {
      validateCubeRegistration(cube);
    }

    return {
      module: ReportEngineModule,
      providers: [{ provide: ReportCubeContribution, useValue: new ReportCubeContribution(cubes) }],
      exports: [ReportCubeContribution],
    };
  }
}
