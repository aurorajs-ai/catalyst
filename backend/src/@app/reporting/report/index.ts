/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  ReportingCreateReportPayload,
  ReportingUpdateReportByIdPayload,
  ReportingUpdateReportsPayload,
} from './application/reporting-report.payload-types.js';
export { ReportingDrizzleReportRepository } from './infrastructure/drizzle/reporting-drizzle-report.repository.js';
export { reportingReportTable } from './infrastructure/drizzle/reporting-drizzle-report.schema.js';

// 3 - import services
import { ReportingCreateReportService } from './application/create/reporting-create-report.service.js';
import { ReportingDeleteReportByIdService } from './application/delete/reporting-delete-report-by-id.service.js';
import { ReportingDeleteReportsService } from './application/delete/reporting-delete-reports.service.js';
import { ReportingFindReportByIdService } from './application/find/reporting-find-report-by-id.service.js';
import { ReportingFindReportService } from './application/find/reporting-find-report.service.js';
import { ReportingGetReportsService } from './application/get/reporting-get-reports.service.js';
import { ReportingPaginateReportsService } from './application/paginate/reporting-paginate-reports.service.js';
import { ReportingUpdateReportByIdService } from './application/update/reporting-update-report-by-id.service.js';
import { ReportingUpdateReportsService } from './application/update/reporting-update-reports.service.js';

// 4 - import handlers
import { ReportingCreateReportHandler } from './application/create/reporting-create-report.handler.js';
import { ReportingDeleteReportByIdHandler } from './application/delete/reporting-delete-report-by-id.handler.js';
import { ReportingDeleteReportsHandler } from './application/delete/reporting-delete-reports.handler.js';
import {
  ExecuteReportInput,
  ReportingExecuteReportReportHandler,
} from './application/execute-report/reporting-execute-report-report.handler.js';
import { toExecuteReportInput } from './application/execute-report/reporting-execute-report.mapper.js';
import { ReportingFindReportByIdHandler } from './application/find/reporting-find-report-by-id.handler.js';
import { ReportingFindReportHandler } from './application/find/reporting-find-report.handler.js';
import { ReportingGetReportingCatalogReportHandler } from './application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.js';
import { ReportingGetReportsHandler } from './application/get/reporting-get-reports.handler.js';
import { ReportingPaginateReportsHandler } from './application/paginate/reporting-paginate-reports.handler.js';
import {
  ReportingToggleReportFavoriteReportHandler,
  ToggleReportFavoriteInput,
} from './application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.js';
import { ReportingUpdateReportExecutionCacheHandler } from './application/update-execution-cache/reporting-update-report-execution-cache.handler.js';
import { ReportingUpdateReportByIdHandler } from './application/update/reporting-update-report-by-id.handler.js';
import { ReportingUpdateReportsHandler } from './application/update/reporting-update-reports.handler.js';

// 5 - export services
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

// 6 - export handlers
export {
  ExecuteReportInput,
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
  toExecuteReportInput,
  ToggleReportFavoriteInput,
};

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
