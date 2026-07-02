/**
 * @aurora-catalyst-generated
 * @source cliter/reporting
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - ReportEngineModule.forFeature([...]): registers report cubes inside the engine's
 *     own DI scope so ReportRegistry sees them (NestJS encapsulation fix).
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
  ReportingDeleteReportsService,
  ReportingFindReportService,
  ReportingGetReportsService,
  ReportingUpdateReportByIdService,
  ReportingUpdateReportExecutionCacheHandler,
} from '@app/reporting/report';
import {
  ReportingCreateReportCategoryService,
  ReportingFindReportCategoryService,
} from '@app/reporting/report-category';
import {
  ReportingCreateReportFavoriteService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteService,
  ReportingGetReportsFavoritesService,
} from '@app/reporting/report-favorite';
import { accountsByRoleCube } from '@app/reporting/report/infrastructure/cubes/accounts-by-role.cube';
import { ReportingSystemReportsSeeder } from '@app/reporting/report/infrastructure/seeds/reporting-system-reports.seed';
import { ExecuteReportService, ReportEngineModule, ReportRegistry } from '@aurora/modules';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ReportingReportApiControllers, ReportingReportApiResolvers } from './report';
import {
  ReportingReportCategoryApiControllers,
  ReportingReportCategoryApiResolvers,
} from './report-category';
import {
  ReportingReportFavoriteApiControllers,
  ReportingReportFavoriteApiResolvers,
} from './report-favorite';
import { ReportingSeeder } from './reporting.seeder';

@Module({
  imports: [
    SharedModule,
    SequelizeModule.forFeature([...ReportingModels]),
    // Phase-1 engine: ReportRegistry, ExecuteReportService, ReportPreflightService, read-only pool.
    // forFeature co-locates AURORA_REPORT and ReportRegistry in the same DI scope so the registry
    // sees the cubes (NestJS encapsulation prevents cross-module token visibility otherwise).
    ReportEngineModule.forFeature([accountsByRoleCube]),
  ],
  controllers: [
    ...ReportingReportApiControllers,
    ...ReportingReportFavoriteApiControllers,
    ...ReportingReportCategoryApiControllers,
  ],
  providers: [
    ReportingSeeder,
    ReportingSystemReportsSeeder,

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
    // GetReportingCatalog: registry for cube-level permission filtering
    {
      provide: 'REPORT_REGISTRY',
      useExisting: ReportRegistry,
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
    // SystemReportsSeeder token bindings — report services
    {
      provide: 'REPORTING_CREATE_REPORT_SERVICE',
      useClass: ReportingCreateReportService,
    },
    {
      provide: 'REPORTING_DELETE_REPORTS_SERVICE',
      useClass: ReportingDeleteReportsService,
    },
    // SystemReportsSeeder token bindings — category services (find-or-create by name)
    {
      provide: 'REPORTING_FIND_REPORT_CATEGORY_SERVICE',
      useClass: ReportingFindReportCategoryService,
    },
    {
      provide: 'REPORTING_CREATE_REPORT_CATEGORY_SERVICE',
      useClass: ReportingCreateReportCategoryService,
    },
    ...ReportingReportCategoryApiResolvers,
  ],
})
export class ReportingModule {}
