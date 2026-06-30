import {
  ReportingReportHandlers,
  ReportingReportModel,
  ReportingReportServices,
  ReportingSequelizeReportRepository,
} from './report';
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
export const ReportingHandlers = [...ReportingReportHandlers, ...ReportingReportFavoriteHandlers];
export const ReportingServices = [...ReportingReportServices, ...ReportingReportFavoriteServices];
export const ReportingModels = [ReportingReportModel, ReportingReportFavoriteModel];
export const ReportingRepositories = [
  ReportingSequelizeReportRepository,
  ReportingSequelizeReportFavoriteRepository,
];
