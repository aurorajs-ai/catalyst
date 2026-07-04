import {
  ReportingDrizzleReportRepository,
  ReportingReportHandlers,
  ReportingReportServices,
} from './report';
import {
  ReportingDrizzleReportCategoryRepository,
  ReportingReportCategoryHandlers,
  ReportingReportCategoryServices,
} from './report-category';
import {
  ReportingDrizzleReportFavoriteRepository,
  ReportingReportFavoriteHandlers,
  ReportingReportFavoriteServices,
} from './report-favorite';

/**
 * @aurora-catalyst-generated
 * @source cliter/reporting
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
