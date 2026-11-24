import {
  ReportingDrizzleReportCategoryRepository,
  ReportingReportCategoryHandlers,
  ReportingReportCategoryServices,
} from './report-category/index.js';
import {
  ReportingDrizzleReportFavoriteRepository,
  ReportingReportFavoriteHandlers,
  ReportingReportFavoriteServices,
} from './report-favorite/index.js';
import {
  ReportingDrizzleReportRepository,
  ReportingReportHandlers,
  ReportingReportServices,
} from './report/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting
 */
export const ReportingHandlers = [
  ...ReportingReportHandlers,
  ...ReportingReportFavoriteHandlers,
  ...ReportingReportCategoryHandlers,
];
export const ReportingServices = [
  ...ReportingReportServices,
  ...ReportingReportFavoriteServices,
  ...ReportingReportCategoryServices,
];
export const ReportingRepositories = [
  ReportingDrizzleReportRepository,
  ReportingDrizzleReportFavoriteRepository,
  ReportingDrizzleReportCategoryRepository,
];
