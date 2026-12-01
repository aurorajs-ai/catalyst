/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ReportingDrizzleReportFavoriteRepository } from './infrastructure/drizzle/reporting-drizzle-report-favorite.repository.js';
export { reportingReportFavoriteTable } from './infrastructure/drizzle/reporting-drizzle-report-favorite.schema.js';

// 3 - import services
import { ReportingCreateReportFavoriteService } from './application/create/reporting-create-report-favorite.service.js';
import { ReportingDeleteReportsFavoritesService } from './application/delete/reporting-delete-reports-favorites.service.js';
import { ReportingFindReportFavoriteByIdService } from './application/find/reporting-find-report-favorite-by-id.service.js';
import { ReportingFindReportFavoriteService } from './application/find/reporting-find-report-favorite.service.js';
import { ReportingGetReportsFavoritesService } from './application/get/reporting-get-reports-favorites.service.js';

// 4 - import handlers
import { ReportingCreateReportFavoriteHandler } from './application/create/reporting-create-report-favorite.handler.js';
import { ReportingDeleteReportsFavoritesHandler } from './application/delete/reporting-delete-reports-favorites.handler.js';
import { ReportingFindReportFavoriteByIdHandler } from './application/find/reporting-find-report-favorite-by-id.handler.js';
import { ReportingFindReportFavoriteHandler } from './application/find/reporting-find-report-favorite.handler.js';
import { ReportingGetReportsFavoritesHandler } from './application/get/reporting-get-reports-favorites.handler.js';

// 5 - export services
export {
  ReportingCreateReportFavoriteService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteByIdService,
  ReportingFindReportFavoriteService,
  ReportingGetReportsFavoritesService,
};

// 6 - export handlers
export {
  ReportingCreateReportFavoriteHandler,
  ReportingDeleteReportsFavoritesHandler,
  ReportingFindReportFavoriteByIdHandler,
  ReportingFindReportFavoriteHandler,
  ReportingGetReportsFavoritesHandler,
};

export const ReportingReportFavoriteHandlers = [
  ReportingCreateReportFavoriteHandler,
  ReportingGetReportsFavoritesHandler,
  ReportingFindReportFavoriteByIdHandler,
  ReportingFindReportFavoriteHandler,
  ReportingDeleteReportsFavoritesHandler,
];

export const ReportingReportFavoriteServices = [
  ReportingCreateReportFavoriteService,
  ReportingGetReportsFavoritesService,
  ReportingFindReportFavoriteService,
  ReportingFindReportFavoriteByIdService,
  ReportingDeleteReportsFavoritesService,
];
