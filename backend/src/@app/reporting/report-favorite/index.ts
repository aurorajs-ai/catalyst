/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ReportingReportFavoriteModel } from './infrastructure/sequelize/reporting-sequelize-report-favorite.model';
export { ReportingSequelizeReportFavoriteRepository } from './infrastructure/sequelize/reporting-sequelize-report-favorite.repository';

// 3 - export services
export {
  ReportingCreateReportFavoriteService,
  ReportingCreateReportsFavoritesService,
  ReportingDeleteReportFavoriteByIdService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteByIdService,
  ReportingFindReportFavoriteService,
  ReportingGetReportsFavoritesService,
  ReportingPaginateReportsFavoritesService,
  ReportingUpdateReportFavoriteByIdService,
};

// 4 - export handlers
export {
  ReportingCreateReportFavoriteHandler,
  ReportingCreateReportsFavoritesHandler,
  ReportingDeleteReportFavoriteByIdHandler,
  ReportingDeleteReportsFavoritesHandler,
  ReportingFindReportFavoriteByIdHandler,
  ReportingFindReportFavoriteHandler,
  ReportingGetReportsFavoritesHandler,
  ReportingPaginateReportsFavoritesHandler,
  ReportingUpdateReportFavoriteByIdHandler,
};

// 5 - import services
import { ReportingCreateReportFavoriteService } from './application/create/reporting-create-report-favorite.service';
import { ReportingCreateReportsFavoritesService } from './application/create/reporting-create-reports-favorites.service';
import { ReportingDeleteReportFavoriteByIdService } from './application/delete/reporting-delete-report-favorite-by-id.service';
import { ReportingDeleteReportsFavoritesService } from './application/delete/reporting-delete-reports-favorites.service';
import { ReportingFindReportFavoriteByIdService } from './application/find/reporting-find-report-favorite-by-id.service';
import { ReportingFindReportFavoriteService } from './application/find/reporting-find-report-favorite.service';
import { ReportingGetReportsFavoritesService } from './application/get/reporting-get-reports-favorites.service';
import { ReportingPaginateReportsFavoritesService } from './application/paginate/reporting-paginate-reports-favorites.service';
import { ReportingUpdateReportFavoriteByIdService } from './application/update/reporting-update-report-favorite-by-id.service';

// 6 - import handlers
import { ReportingCreateReportFavoriteHandler } from './application/create/reporting-create-report-favorite.handler';
import { ReportingCreateReportsFavoritesHandler } from './application/create/reporting-create-reports-favorites.handler';
import { ReportingDeleteReportFavoriteByIdHandler } from './application/delete/reporting-delete-report-favorite-by-id.handler';
import { ReportingDeleteReportsFavoritesHandler } from './application/delete/reporting-delete-reports-favorites.handler';
import { ReportingFindReportFavoriteByIdHandler } from './application/find/reporting-find-report-favorite-by-id.handler';
import { ReportingFindReportFavoriteHandler } from './application/find/reporting-find-report-favorite.handler';
import { ReportingGetReportsFavoritesHandler } from './application/get/reporting-get-reports-favorites.handler';
import { ReportingPaginateReportsFavoritesHandler } from './application/paginate/reporting-paginate-reports-favorites.handler';
import { ReportingUpdateReportFavoriteByIdHandler } from './application/update/reporting-update-report-favorite-by-id.handler';

export const ReportingReportFavoriteHandlers = [
  ReportingCreateReportFavoriteHandler,
  ReportingCreateReportsFavoritesHandler,
  ReportingPaginateReportsFavoritesHandler,
  ReportingGetReportsFavoritesHandler,
  ReportingFindReportFavoriteByIdHandler,
  ReportingFindReportFavoriteHandler,
  ReportingUpdateReportFavoriteByIdHandler,
  ReportingDeleteReportFavoriteByIdHandler,
  ReportingDeleteReportsFavoritesHandler,
];

export const ReportingReportFavoriteServices = [
  ReportingCreateReportFavoriteService,
  ReportingCreateReportsFavoritesService,
  ReportingPaginateReportsFavoritesService,
  ReportingGetReportsFavoritesService,
  ReportingFindReportFavoriteService,
  ReportingFindReportFavoriteByIdService,
  ReportingUpdateReportFavoriteByIdService,
  ReportingDeleteReportFavoriteByIdService,
  ReportingDeleteReportsFavoritesService,
];
