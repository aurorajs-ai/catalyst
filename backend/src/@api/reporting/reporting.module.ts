/**
 * @aurora-catalyst-generated
 * @source cliter/reporting
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - ReportEngineModule.forRoot(): imported ONCE here — owns the single ReportRegistry,
 *     ExecuteReportService, ReportPreflightService and the read-only pool (design D13).
 *     Cubes owned by OTHER bounded contexts are contributed by THEIR OWN `@api` module
 *     via `ReportEngineModule.forFeature([...])` (e.g. `accounts-by-role` is contributed
 *     by `@api/iam/iam.module.ts` — D14). This module contributes none of its own.
 *   - DI token bindings: wires services/handlers into the hand-written handlers
 *     that use string injection tokens (REPORTING_*, EXECUTE_REPORT_SERVICE, etc.).
 *   - ReportingUpdateReportExecutionCacheHandler: registered as provider (not in barrel).
 *   - ReportingSeedReportCategoriesService + ReportingSystemReportLoaderService:
 *     hand-written providers (concrete-class DI, no string tokens) invoked from
 *     `reporting.seeder.ts` to seed categories and converge cube-declared system
 *     reports. Replace the deleted `ReportingSystemReportsSeeder`.
 */
import {
  ReportingHandlers,
  ReportingRepositories,
  ReportingServices,
} from '@app/reporting/index.js';
import { ReportingSeedReportCategoriesService } from '@app/reporting/report-category/application/create/reporting-seed-report-categories.service.js';
import {
  ReportingCreateReportFavoriteService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteService,
  ReportingGetReportsFavoritesService,
} from '@app/reporting/report-favorite/index.js';
import {
  ReportingFindReportByIdService,
  ReportingGetReportsService,
  ReportingUpdateReportByIdService,
  ReportingUpdateReportExecutionCacheHandler,
} from '@app/reporting/report/index.js';
import { boundedContexts, permissions } from '@app/reporting/reporting.seed.js';
import { ReportingSystemReportLoaderService } from '@app/reporting/shared/services/reporting-system-report-loader.service.js';
import { ExecuteReportService, ReportEngineModule, ReportRegistry } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  ReportingReportCategoryApiControllers,
  ReportingReportCategoryApiResolvers,
} from './report-category/index.js';
import {
  ReportingReportFavoriteApiControllers,
  ReportingReportFavoriteApiResolvers,
} from './report-favorite/index.js';
import { ReportingReportApiControllers, ReportingReportApiResolvers } from './report/index.js';
import { ReportingSeeder } from './reporting.seeder.js';

@Module({
  imports: [
    SharedModule,
    // forRoot() (design D13): owns the single ReportRegistry, ExecuteReportService,
    // ReportPreflightService and the read-only pool. Imported ONCE, here. This BC
    // contributes no cube of its own — accounts-by-role moved to iam (D14).
    ReportEngineModule.forRoot(),
  ],
  controllers: [
    ...ReportingReportApiControllers,
    ...ReportingReportFavoriteApiControllers,
    ...ReportingReportCategoryApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ReportingSeeder,
    ReportingSeedReportCategoriesService,
    ReportingSystemReportLoaderService,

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
    // ExecuteReport loads the stored report row by id (design D2) — execution by
    // instance, never by a client-supplied definitionKey + selection.
    {
      provide: 'REPORTING_FIND_REPORT_BY_ID_SERVICE',
      useClass: ReportingFindReportByIdService,
    },
    // UpdateExecutionCache token bindings — by id (D2), no tenant lookup needed.
    {
      provide: 'REPORTING_UPDATE_REPORT_BY_ID_SERVICE',
      useClass: ReportingUpdateReportByIdService,
    },
    ...ReportingReportCategoryApiResolvers,
  ],
})
export class ReportingModule {}
