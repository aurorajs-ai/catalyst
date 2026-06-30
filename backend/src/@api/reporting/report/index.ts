/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportDto } from './dto/reporting-create-report.dto';
export { ReportingReportDto } from './dto/reporting-report.dto';
export { ReportingUpdateReportByIdDto } from './dto/reporting-update-report-by-id.dto';
export { ReportingUpdateReportsDto } from './dto/reporting-update-reports.dto';

// 2 - export controllers
export {
  ReportingCreateReportController,
  ReportingDeleteReportByIdController,
  ReportingDeleteReportsController,
  ReportingExecuteReportReportController,
  ReportingFindReportByIdController,
  ReportingFindReportController,
  ReportingGetReportingCatalogReportController,
  ReportingGetReportsController,
  ReportingPaginateReportsController,
  ReportingToggleReportFavoriteReportController,
  ReportingUpdateReportByIdController,
  ReportingUpdateReportsController,
};

// 3 - export resolvers
export {
  ReportingCreateReportResolver,
  ReportingDeleteReportByIdResolver,
  ReportingDeleteReportsResolver,
  ReportingExecuteReportReportResolver,
  ReportingFindReportByIdResolver,
  ReportingFindReportResolver,
  ReportingGetReportingCatalogReportResolver,
  ReportingGetReportsResolver,
  ReportingPaginateReportsResolver,
  ReportingToggleReportFavoriteReportResolver,
  ReportingUpdateReportByIdResolver,
  ReportingUpdateReportsResolver,
};

// 4 - import controllers
import { ReportingCreateReportController } from './controllers/reporting-create-report.controller';
import { ReportingDeleteReportByIdController } from './controllers/reporting-delete-report-by-id.controller';
import { ReportingDeleteReportsController } from './controllers/reporting-delete-reports.controller';
import { ReportingExecuteReportReportController } from './controllers/reporting-execute-report-report.controller';
import { ReportingFindReportByIdController } from './controllers/reporting-find-report-by-id.controller';
import { ReportingFindReportController } from './controllers/reporting-find-report.controller';
import { ReportingGetReportingCatalogReportController } from './controllers/reporting-get-reporting-catalog-report.controller';
import { ReportingGetReportsController } from './controllers/reporting-get-reports.controller';
import { ReportingPaginateReportsController } from './controllers/reporting-paginate-reports.controller';
import { ReportingToggleReportFavoriteReportController } from './controllers/reporting-toggle-report-favorite-report.controller';
import { ReportingUpdateReportByIdController } from './controllers/reporting-update-report-by-id.controller';
import { ReportingUpdateReportsController } from './controllers/reporting-update-reports.controller';

// 5 - import resolvers
import { ReportingCreateReportResolver } from './resolvers/reporting-create-report.resolver';
import { ReportingDeleteReportByIdResolver } from './resolvers/reporting-delete-report-by-id.resolver';
import { ReportingDeleteReportsResolver } from './resolvers/reporting-delete-reports.resolver';
import { ReportingExecuteReportReportResolver } from './resolvers/reporting-execute-report-report.resolver';
import { ReportingFindReportByIdResolver } from './resolvers/reporting-find-report-by-id.resolver';
import { ReportingFindReportResolver } from './resolvers/reporting-find-report.resolver';
import { ReportingGetReportingCatalogReportResolver } from './resolvers/reporting-get-reporting-catalog-report.resolver';
import { ReportingGetReportsResolver } from './resolvers/reporting-get-reports.resolver';
import { ReportingPaginateReportsResolver } from './resolvers/reporting-paginate-reports.resolver';
import { ReportingToggleReportFavoriteReportResolver } from './resolvers/reporting-toggle-report-favorite-report.resolver';
import { ReportingUpdateReportByIdResolver } from './resolvers/reporting-update-report-by-id.resolver';
import { ReportingUpdateReportsResolver } from './resolvers/reporting-update-reports.resolver';

export const ReportingReportApiControllers = [
  ReportingCreateReportController,
  ReportingPaginateReportsController,
  ReportingGetReportsController,
  ReportingFindReportByIdController,
  ReportingFindReportController,
  ReportingUpdateReportByIdController,
  ReportingUpdateReportsController,
  ReportingDeleteReportByIdController,
  ReportingDeleteReportsController,
  ReportingExecuteReportReportController,
  ReportingGetReportingCatalogReportController,
  ReportingToggleReportFavoriteReportController,
];

export const ReportingReportApiResolvers = [
  ReportingCreateReportResolver,
  ReportingPaginateReportsResolver,
  ReportingGetReportsResolver,
  ReportingFindReportByIdResolver,
  ReportingFindReportResolver,
  ReportingUpdateReportByIdResolver,
  ReportingUpdateReportsResolver,
  ReportingDeleteReportByIdResolver,
  ReportingDeleteReportsResolver,
  ReportingExecuteReportReportResolver,
  ReportingGetReportingCatalogReportResolver,
  ReportingToggleReportFavoriteReportResolver,
];
