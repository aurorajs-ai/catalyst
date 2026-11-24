/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportDto } from './dto/reporting-create-report.dto.js';
export { ReportingReportDto } from './dto/reporting-report.dto.js';
export { ReportingUpdateReportByIdDto } from './dto/reporting-update-report-by-id.dto.js';
export { ReportingUpdateReportsDto } from './dto/reporting-update-reports.dto.js';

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
import { ReportingCreateReportController } from './controllers/reporting-create-report.controller.js';
import { ReportingDeleteReportByIdController } from './controllers/reporting-delete-report-by-id.controller.js';
import { ReportingDeleteReportsController } from './controllers/reporting-delete-reports.controller.js';
import { ReportingExecuteReportReportController } from './controllers/reporting-execute-report-report.controller.js';
import { ReportingFindReportByIdController } from './controllers/reporting-find-report-by-id.controller.js';
import { ReportingFindReportController } from './controllers/reporting-find-report.controller.js';
import { ReportingGetReportingCatalogReportController } from './controllers/reporting-get-reporting-catalog-report.controller.js';
import { ReportingGetReportsController } from './controllers/reporting-get-reports.controller.js';
import { ReportingPaginateReportsController } from './controllers/reporting-paginate-reports.controller.js';
import { ReportingToggleReportFavoriteReportController } from './controllers/reporting-toggle-report-favorite-report.controller.js';
import { ReportingUpdateReportByIdController } from './controllers/reporting-update-report-by-id.controller.js';
import { ReportingUpdateReportsController } from './controllers/reporting-update-reports.controller.js';

// 5 - import resolvers
import { ReportingCreateReportResolver } from './resolvers/reporting-create-report.resolver.js';
import { ReportingDeleteReportByIdResolver } from './resolvers/reporting-delete-report-by-id.resolver.js';
import { ReportingDeleteReportsResolver } from './resolvers/reporting-delete-reports.resolver.js';
import { ReportingExecuteReportReportResolver } from './resolvers/reporting-execute-report-report.resolver.js';
import { ReportingFindReportByIdResolver } from './resolvers/reporting-find-report-by-id.resolver.js';
import { ReportingFindReportResolver } from './resolvers/reporting-find-report.resolver.js';
import { ReportingGetReportingCatalogReportResolver } from './resolvers/reporting-get-reporting-catalog-report.resolver.js';
import { ReportingGetReportsResolver } from './resolvers/reporting-get-reports.resolver.js';
import { ReportingPaginateReportsResolver } from './resolvers/reporting-paginate-reports.resolver.js';
import { ReportingToggleReportFavoriteReportResolver } from './resolvers/reporting-toggle-report-favorite-report.resolver.js';
import { ReportingUpdateReportByIdResolver } from './resolvers/reporting-update-report-by-id.resolver.js';
import { ReportingUpdateReportsResolver } from './resolvers/reporting-update-reports.resolver.js';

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
