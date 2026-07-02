/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ReportingReportCategoryModel } from './infrastructure/sequelize/reporting-sequelize-report-category.model';
export { ReportingSequelizeReportCategoryRepository } from './infrastructure/sequelize/reporting-sequelize-report-category.repository';

// 3 - export services
export {
  ReportingCreateReportCategoryService,
  ReportingDeleteReportCategoriesService,
  ReportingDeleteReportCategoryByIdService,
  ReportingFindReportCategoryByIdService,
  ReportingFindReportCategoryService,
  ReportingGetReportCategoriesService,
  ReportingPaginateReportCategoriesService,
  ReportingUpdateReportCategoriesService,
  ReportingUpdateReportCategoryByIdService,
};

// 4 - export handlers
export {
  ReportingCreateReportCategoryHandler,
  ReportingDeleteReportCategoriesHandler,
  ReportingDeleteReportCategoryByIdHandler,
  ReportingFindReportCategoryByIdHandler,
  ReportingFindReportCategoryHandler,
  ReportingGetReportCategoriesHandler,
  ReportingPaginateReportCategoriesHandler,
  ReportingUpdateReportCategoriesHandler,
  ReportingUpdateReportCategoryByIdHandler,
};

// 5 - import services
import { ReportingCreateReportCategoryService } from './application/create/reporting-create-report-category.service';
import { ReportingDeleteReportCategoriesService } from './application/delete/reporting-delete-report-categories.service';
import { ReportingDeleteReportCategoryByIdService } from './application/delete/reporting-delete-report-category-by-id.service';
import { ReportingFindReportCategoryByIdService } from './application/find/reporting-find-report-category-by-id.service';
import { ReportingFindReportCategoryService } from './application/find/reporting-find-report-category.service';
import { ReportingGetReportCategoriesService } from './application/get/reporting-get-report-categories.service';
import { ReportingPaginateReportCategoriesService } from './application/paginate/reporting-paginate-report-categories.service';
import { ReportingUpdateReportCategoriesService } from './application/update/reporting-update-report-categories.service';
import { ReportingUpdateReportCategoryByIdService } from './application/update/reporting-update-report-category-by-id.service';

// 6 - import handlers
import { ReportingCreateReportCategoryHandler } from './application/create/reporting-create-report-category.handler';
import { ReportingDeleteReportCategoriesHandler } from './application/delete/reporting-delete-report-categories.handler';
import { ReportingDeleteReportCategoryByIdHandler } from './application/delete/reporting-delete-report-category-by-id.handler';
import { ReportingFindReportCategoryByIdHandler } from './application/find/reporting-find-report-category-by-id.handler';
import { ReportingFindReportCategoryHandler } from './application/find/reporting-find-report-category.handler';
import { ReportingGetReportCategoriesHandler } from './application/get/reporting-get-report-categories.handler';
import { ReportingPaginateReportCategoriesHandler } from './application/paginate/reporting-paginate-report-categories.handler';
import { ReportingUpdateReportCategoriesHandler } from './application/update/reporting-update-report-categories.handler';
import { ReportingUpdateReportCategoryByIdHandler } from './application/update/reporting-update-report-category-by-id.handler';

export const ReportingReportCategoryHandlers = [
  ReportingCreateReportCategoryHandler,
  ReportingPaginateReportCategoriesHandler,
  ReportingGetReportCategoriesHandler,
  ReportingFindReportCategoryByIdHandler,
  ReportingFindReportCategoryHandler,
  ReportingUpdateReportCategoryByIdHandler,
  ReportingUpdateReportCategoriesHandler,
  ReportingDeleteReportCategoryByIdHandler,
  ReportingDeleteReportCategoriesHandler,
];

export const ReportingReportCategoryServices = [
  ReportingCreateReportCategoryService,
  ReportingPaginateReportCategoriesService,
  ReportingGetReportCategoriesService,
  ReportingFindReportCategoryService,
  ReportingFindReportCategoryByIdService,
  ReportingUpdateReportCategoryByIdService,
  ReportingUpdateReportCategoriesService,
  ReportingDeleteReportCategoryByIdService,
  ReportingDeleteReportCategoriesService,
];
