/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportFavoriteDto } from './dto/reporting-create-report-favorite.dto';
export { ReportingReportFavoriteDto } from './dto/reporting-report-favorite.dto';
export { ReportingUpdateReportFavoriteByIdDto } from './dto/reporting-update-report-favorite-by-id.dto';
export { ReportingUpdateReportsFavoritesDto } from './dto/reporting-update-reports-favorites.dto';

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
import { ReportingCreateReportFavoriteController } from './controllers/reporting-create-report-favorite.controller';
import { ReportingCreateReportsFavoritesController } from './controllers/reporting-create-reports-favorites.controller';
import { ReportingDeleteReportFavoriteByIdController } from './controllers/reporting-delete-report-favorite-by-id.controller';
import { ReportingDeleteReportsFavoritesController } from './controllers/reporting-delete-reports-favorites.controller';
import { ReportingFindReportFavoriteByIdController } from './controllers/reporting-find-report-favorite-by-id.controller';
import { ReportingFindReportFavoriteController } from './controllers/reporting-find-report-favorite.controller';
import { ReportingGetReportsFavoritesController } from './controllers/reporting-get-reports-favorites.controller';
import { ReportingPaginateReportsFavoritesController } from './controllers/reporting-paginate-reports-favorites.controller';
import { ReportingUpdateReportFavoriteByIdController } from './controllers/reporting-update-report-favorite-by-id.controller';

// 5 - import resolvers
import { ReportingCreateReportFavoriteResolver } from './resolvers/reporting-create-report-favorite.resolver';
import { ReportingCreateReportsFavoritesResolver } from './resolvers/reporting-create-reports-favorites.resolver';
import { ReportingDeleteReportFavoriteByIdResolver } from './resolvers/reporting-delete-report-favorite-by-id.resolver';
import { ReportingDeleteReportsFavoritesResolver } from './resolvers/reporting-delete-reports-favorites.resolver';
import { ReportingFindReportFavoriteByIdResolver } from './resolvers/reporting-find-report-favorite-by-id.resolver';
import { ReportingFindReportFavoriteResolver } from './resolvers/reporting-find-report-favorite.resolver';
import { ReportingGetReportsFavoritesResolver } from './resolvers/reporting-get-reports-favorites.resolver';
import { ReportingPaginateReportsFavoritesResolver } from './resolvers/reporting-paginate-reports-favorites.resolver';
import { ReportingUpdateReportFavoriteByIdResolver } from './resolvers/reporting-update-report-favorite-by-id.resolver';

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
