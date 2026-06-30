/**
 * @aurora-catalyst-generated
 * @source cliter/reporting
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - ReportEngineModule import: Phase-1 engine (read-only pool + preflight).
 *   - createReportAccumulator + provideReport: registers the report cubes.
 *   - DI token bindings: wires services/handlers into the hand-written handlers
 *     that use string injection tokens (REPORTING_*, EXECUTE_REPORT_SERVICE, etc.).
 *   - ReportingUpdateReportExecutionCacheHandler: registered as provider (not in barrel).
 */
import {
  ReportingHandlers,
  ReportingModels,
  ReportingRepositories,
  ReportingServices,
} from '@app/reporting';
import {
  ReportingCreateReportService,
  ReportingFindReportService,
  ReportingGetReportsService,
  ReportingUpdateReportByIdService,
  ReportingUpdateReportExecutionCacheHandler,
} from '@app/reporting/report';
import {
  ReportingCreateReportFavoriteService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteService,
  ReportingGetReportsFavoritesService,
} from '@app/reporting/report-favorite';
import { accountsByRoleCube } from '@app/reporting/report/infrastructure/cubes/accounts-by-role.cube';
import { ReportingSystemReportsSeeder } from '@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed';
import {
  createReportAccumulator,
  ExecuteReportService,
  provideReport,
  ReportEngineModule,
} from '@aurora/report-engine';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ReportingReportApiControllers, ReportingReportApiResolvers } from './report';
import {
  ReportingReportFavoriteApiControllers,
  ReportingReportFavoriteApiResolvers,
} from './report-favorite';
import { ReportingSeeder } from './reporting.seeder';

// One accumulator per module — all provideReport calls share this array reference
const cubes = createReportAccumulator();

@Module({
  imports: [
    SharedModule,
    SequelizeModule.forFeature([...ReportingModels]),
    // Phase-1 engine: ReportRegistry, ExecuteReportService, ReportPreflightService, read-only pool
    ReportEngineModule,
  ],
  controllers: [...ReportingReportApiControllers, ...ReportingReportFavoriteApiControllers],
  providers: [
    ReportingSeeder,
    ReportingSystemReportsSeeder,

    // ─────────────────────────────────────────────────────────────────────
    // Report cube registration — barrel-and-spread pattern (shared accumulator)
    // IAM cube: accounts grouped by role and active status.
    // ─────────────────────────────────────────────────────────────────────
    ...provideReport(accountsByRoleCube, cubes),

    // ─────────────────────────────────────────────────────────────────────
    // Generated CRUD handlers + services + repositories
    // ─────────────────────────────────────────────────────────────────────
    ...ReportingHandlers,
    ...ReportingServices,
    ...ReportingRepositories,
    ...ReportingReportApiResolvers,
    ...ReportingReportFavoriteApiResolvers,

    // ─────────────────────────────────────────────────────────────────────
    // Hand-written handler — not in generated barrel (new file)
    // ─────────────────────────────────────────────────────────────────────
    ReportingUpdateReportExecutionCacheHandler,

    // ─────────────────────────────────────────────────────────────────────
    // DI token bindings for hand-written handlers
    // GetReportingCatalog uses string tokens to avoid circular imports
    // ─────────────────────────────────────────────────────────────────────
    {
      provide: 'REPORTING_GET_REPORTS_SERVICE',
      useClass: ReportingGetReportsService,
    },
    {
      provide: 'REPORTING_GET_REPORT_FAVORITES_SERVICE',
      useClass: ReportingGetReportsFavoritesService,
    },
    // ToggleReportFavorite token bindings
    {
      provide: 'REPORTING_FIND_REPORT_FAVORITE_SERVICE',
      useClass: ReportingFindReportFavoriteService,
    },
    {
      provide: 'REPORTING_CREATE_REPORT_FAVORITE_SERVICE',
      useClass: ReportingCreateReportFavoriteService,
    },
    {
      provide: 'REPORTING_DELETE_REPORT_FAVORITE_SERVICE',
      useClass: ReportingDeleteReportsFavoritesService,
    },
    // ExecuteReport token bindings
    {
      provide: 'EXECUTE_REPORT_SERVICE',
      useExisting: ExecuteReportService,
    },
    {
      provide: 'UPDATE_REPORT_EXECUTION_CACHE_HANDLER',
      useExisting: ReportingUpdateReportExecutionCacheHandler,
    },
    // UpdateExecutionCache token bindings
    {
      provide: 'REPORTING_UPDATE_REPORT_BY_ID_SERVICE',
      useClass: ReportingUpdateReportByIdService,
    },
    {
      provide: 'REPORTING_FIND_REPORT_SERVICE',
      useClass: ReportingFindReportService,
    },
    // SystemReportsSeeder token bindings
    {
      provide: 'REPORTING_CREATE_REPORT_SERVICE',
      useClass: ReportingCreateReportService,
    },
  ],
})
export class ReportingModule {}
