import {
  ReportingReportHandlers,
  ReportingReportModel,
  ReportingReportServices,
  ReportingSequelizeReportRepository,
} from './report';
import {
  ReportingReportCategoryHandlers,
  ReportingReportCategoryModel,
  ReportingReportCategoryServices,
  ReportingSequelizeReportCategoryRepository,
} from './report-category';
import {
  ReportingReportFavoriteHandlers,
  ReportingReportFavoriteModel,
  ReportingReportFavoriteServices,
  ReportingSequelizeReportFavoriteRepository,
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
export const ReportingModels = [
  ReportingReportModel,
  ReportingReportFavoriteModel,
  ReportingReportCategoryModel,
];
export const ReportingRepositories = [
  ReportingSequelizeReportRepository,
  ReportingSequelizeReportFavoriteRepository,
  ReportingSequelizeReportCategoryRepository,
];
