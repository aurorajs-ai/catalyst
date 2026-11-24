/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportFavoriteDto } from './dto/reporting-create-report-favorite.dto.js';
export { ReportingReportFavoriteDto } from './dto/reporting-report-favorite.dto.js';
export { ReportingUpdateReportFavoriteByIdDto } from './dto/reporting-update-report-favorite-by-id.dto.js';
export { ReportingUpdateReportsFavoritesDto } from './dto/reporting-update-reports-favorites.dto.js';

// 2 - export controllers
export {
  ReportingCreateReportFavoriteController,
  ReportingCreateReportsFavoritesController,
  ReportingDeleteReportFavoriteByIdController,
  ReportingDeleteReportsFavoritesController,
  ReportingFindReportFavoriteByIdController,
  ReportingFindReportFavoriteController,
  ReportingGetReportsFavoritesController,
  ReportingPaginateReportsFavoritesController,
  ReportingUpdateReportFavoriteByIdController,
};

// 3 - export resolvers
export {
  ReportingCreateReportFavoriteResolver,
  ReportingCreateReportsFavoritesResolver,
  ReportingDeleteReportFavoriteByIdResolver,
  ReportingDeleteReportsFavoritesResolver,
  ReportingFindReportFavoriteByIdResolver,
  ReportingFindReportFavoriteResolver,
  ReportingGetReportsFavoritesResolver,
  ReportingPaginateReportsFavoritesResolver,
  ReportingUpdateReportFavoriteByIdResolver,
};

// 4 - import controllers
import { ReportingCreateReportFavoriteController } from './controllers/reporting-create-report-favorite.controller.js';
import { ReportingCreateReportsFavoritesController } from './controllers/reporting-create-reports-favorites.controller.js';
import { ReportingDeleteReportFavoriteByIdController } from './controllers/reporting-delete-report-favorite-by-id.controller.js';
import { ReportingDeleteReportsFavoritesController } from './controllers/reporting-delete-reports-favorites.controller.js';
import { ReportingFindReportFavoriteByIdController } from './controllers/reporting-find-report-favorite-by-id.controller.js';
import { ReportingFindReportFavoriteController } from './controllers/reporting-find-report-favorite.controller.js';
import { ReportingGetReportsFavoritesController } from './controllers/reporting-get-reports-favorites.controller.js';
import { ReportingPaginateReportsFavoritesController } from './controllers/reporting-paginate-reports-favorites.controller.js';
import { ReportingUpdateReportFavoriteByIdController } from './controllers/reporting-update-report-favorite-by-id.controller.js';

// 5 - import resolvers
import { ReportingCreateReportFavoriteResolver } from './resolvers/reporting-create-report-favorite.resolver.js';
import { ReportingCreateReportsFavoritesResolver } from './resolvers/reporting-create-reports-favorites.resolver.js';
import { ReportingDeleteReportFavoriteByIdResolver } from './resolvers/reporting-delete-report-favorite-by-id.resolver.js';
import { ReportingDeleteReportsFavoritesResolver } from './resolvers/reporting-delete-reports-favorites.resolver.js';
import { ReportingFindReportFavoriteByIdResolver } from './resolvers/reporting-find-report-favorite-by-id.resolver.js';
import { ReportingFindReportFavoriteResolver } from './resolvers/reporting-find-report-favorite.resolver.js';
import { ReportingGetReportsFavoritesResolver } from './resolvers/reporting-get-reports-favorites.resolver.js';
import { ReportingPaginateReportsFavoritesResolver } from './resolvers/reporting-paginate-reports-favorites.resolver.js';
import { ReportingUpdateReportFavoriteByIdResolver } from './resolvers/reporting-update-report-favorite-by-id.resolver.js';

export const ReportingReportFavoriteApiControllers = [
  ReportingCreateReportFavoriteController,
  ReportingCreateReportsFavoritesController,
  ReportingPaginateReportsFavoritesController,
  ReportingGetReportsFavoritesController,
  ReportingFindReportFavoriteByIdController,
  ReportingFindReportFavoriteController,
  ReportingUpdateReportFavoriteByIdController,
  ReportingDeleteReportFavoriteByIdController,
  ReportingDeleteReportsFavoritesController,
];

export const ReportingReportFavoriteApiResolvers = [
  ReportingCreateReportFavoriteResolver,
  ReportingCreateReportsFavoritesResolver,
  ReportingPaginateReportsFavoritesResolver,
  ReportingGetReportsFavoritesResolver,
  ReportingFindReportFavoriteByIdResolver,
  ReportingFindReportFavoriteResolver,
  ReportingUpdateReportFavoriteByIdResolver,
  ReportingDeleteReportFavoriteByIdResolver,
  ReportingDeleteReportsFavoritesResolver,
];
