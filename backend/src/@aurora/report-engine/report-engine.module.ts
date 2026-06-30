import { Module } from '@nestjs/common';

import {
  CARDINALITY_GUARD_TOKEN,
  ExecuteReportService,
  SELECTION_VALIDATOR_TOKEN,
} from './execute-report.service';
import { checkCardinality } from './report-cardinality.guard';
import { reportDbPoolProvider } from './report-db-pool.provider';
import { ReportPreflightService } from './report-preflight.service';
import { ReportQueryBuilder } from './report-query.builder';
import { ReportRegistry } from './report-registry';
import { validateReportSelection } from './report-selection.validator';
import { ReportTenantScoper } from './report-tenant.scoper';
import { ClientMode } from './result-modes/client-mode';
import { ServerMode } from './result-modes/server-mode';

/**
 * NestJS module for the report engine framework primitive.
 *
 * Import this module in any BC that needs to expose report execution.
 * Register cubes via `provideReport(cube, accumulator)` in the importing module's
 * providers array — the last `AURORA_REPORT` provider wins (array reference is shared).
 *
 * Exported providers:
 *   - `ReportRegistry`         — find cubes by key, list all.
 *   - `ExecuteReportService`   — full pipeline: resolve → validate → scope → execute.
 *   - `ReportPreflightService` — OnModuleInit boot check (read-only pool verification).
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Module({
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
})
export class ReportEngineModule {}
