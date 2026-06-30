/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ReportingReportModel } from './infrastructure/sequelize/reporting-sequelize-report.model';
export { ReportingSequelizeReportRepository } from './infrastructure/sequelize/reporting-sequelize-report.repository';

// 3 - export services
export {
  ReportingCreateReportService,
  ReportingDeleteReportByIdService,
  ReportingDeleteReportsService,
  ReportingFindReportByIdService,
  ReportingFindReportService,
  ReportingGetReportsService,
  ReportingPaginateReportsService,
  ReportingUpdateReportByIdService,
  ReportingUpdateReportsService,
};

// 4 - export handlers
export {
  ReportingCreateReportHandler,
  ReportingDeleteReportByIdHandler,
  ReportingDeleteReportsHandler,
  ReportingExecuteReportReportHandler,
  ReportingFindReportByIdHandler,
  ReportingFindReportHandler,
  ReportingGetReportingCatalogReportHandler,
  ReportingGetReportsHandler,
  ReportingPaginateReportsHandler,
  ReportingToggleReportFavoriteReportHandler,
  ReportingUpdateReportByIdHandler,
  ReportingUpdateReportExecutionCacheHandler,
  ReportingUpdateReportsHandler,
};

// 4b - export hand-written handler input interfaces (transport layer needs these)
export type { ExecuteReportInput } from './application/execute-report/reporting-execute-report-report.handler';
export type { ToggleReportFavoriteInput } from './application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler';

// 5 - import services
import { ReportingCreateReportService } from './application/create/reporting-create-report.service';
import { ReportingDeleteReportByIdService } from './application/delete/reporting-delete-report-by-id.service';
import { ReportingDeleteReportsService } from './application/delete/reporting-delete-reports.service';
import { ReportingFindReportByIdService } from './application/find/reporting-find-report-by-id.service';
import { ReportingFindReportService } from './application/find/reporting-find-report.service';
import { ReportingGetReportsService } from './application/get/reporting-get-reports.service';
import { ReportingPaginateReportsService } from './application/paginate/reporting-paginate-reports.service';
import { ReportingUpdateReportByIdService } from './application/update/reporting-update-report-by-id.service';
import { ReportingUpdateReportsService } from './application/update/reporting-update-reports.service';

// 6 - import handlers
import { ReportingCreateReportHandler } from './application/create/reporting-create-report.handler';
import { ReportingDeleteReportByIdHandler } from './application/delete/reporting-delete-report-by-id.handler';
import { ReportingDeleteReportsHandler } from './application/delete/reporting-delete-reports.handler';
import { ReportingExecuteReportReportHandler } from './application/execute-report/reporting-execute-report-report.handler';
import { ReportingFindReportByIdHandler } from './application/find/reporting-find-report-by-id.handler';
import { ReportingFindReportHandler } from './application/find/reporting-find-report.handler';
import { ReportingGetReportingCatalogReportHandler } from './application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler';
import { ReportingGetReportsHandler } from './application/get/reporting-get-reports.handler';
import { ReportingPaginateReportsHandler } from './application/paginate/reporting-paginate-reports.handler';
import { ReportingToggleReportFavoriteReportHandler } from './application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler';
import { ReportingUpdateReportExecutionCacheHandler } from './application/update-execution-cache/reporting-update-report-execution-cache.handler';
import { ReportingUpdateReportByIdHandler } from './application/update/reporting-update-report-by-id.handler';
import { ReportingUpdateReportsHandler } from './application/update/reporting-update-reports.handler';

export const ReportingReportHandlers = [
  ReportingCreateReportHandler,
  ReportingPaginateReportsHandler,
  ReportingGetReportsHandler,
  ReportingFindReportByIdHandler,
  ReportingFindReportHandler,
  ReportingUpdateReportByIdHandler,
  ReportingUpdateReportsHandler,
  ReportingDeleteReportByIdHandler,
  ReportingDeleteReportsHandler,
  ReportingExecuteReportReportHandler,
  ReportingGetReportingCatalogReportHandler,
  ReportingToggleReportFavoriteReportHandler,
  ReportingUpdateReportExecutionCacheHandler,
];

export const ReportingReportServices = [
  ReportingCreateReportService,
  ReportingPaginateReportsService,
  ReportingGetReportsService,
  ReportingFindReportService,
  ReportingFindReportByIdService,
  ReportingUpdateReportByIdService,
  ReportingUpdateReportsService,
  ReportingDeleteReportByIdService,
  ReportingDeleteReportsService,
];
