/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ReportingDrizzleReportCategoryRepository } from './infrastructure/drizzle/reporting-drizzle-report-category.repository.js';
export { reportingReportCategoryTable } from './infrastructure/drizzle/reporting-drizzle-report-category.schema.js';

// 3 - import services
import { ReportingCreateReportCategoryService } from './application/create/reporting-create-report-category.service.js';
import { ReportingDeleteReportCategoriesService } from './application/delete/reporting-delete-report-categories.service.js';
import { ReportingDeleteReportCategoryByIdService } from './application/delete/reporting-delete-report-category-by-id.service.js';
import { ReportingFindReportCategoryByIdService } from './application/find/reporting-find-report-category-by-id.service.js';
import { ReportingFindReportCategoryService } from './application/find/reporting-find-report-category.service.js';
import { ReportingGetReportCategoriesService } from './application/get/reporting-get-report-categories.service.js';
import { ReportingPaginateReportCategoriesService } from './application/paginate/reporting-paginate-report-categories.service.js';
import { ReportingUpdateReportCategoriesService } from './application/update/reporting-update-report-categories.service.js';
import { ReportingUpdateReportCategoryByIdService } from './application/update/reporting-update-report-category-by-id.service.js';

// 4 - import handlers
import { ReportingCreateReportCategoryHandler } from './application/create/reporting-create-report-category.handler.js';
import { ReportingDeleteReportCategoriesHandler } from './application/delete/reporting-delete-report-categories.handler.js';
import { ReportingDeleteReportCategoryByIdHandler } from './application/delete/reporting-delete-report-category-by-id.handler.js';
import { ReportingFindReportCategoryByIdHandler } from './application/find/reporting-find-report-category-by-id.handler.js';
import { ReportingFindReportCategoryHandler } from './application/find/reporting-find-report-category.handler.js';
import { ReportingGetReportCategoriesHandler } from './application/get/reporting-get-report-categories.handler.js';
import { ReportingPaginateReportCategoriesHandler } from './application/paginate/reporting-paginate-report-categories.handler.js';
import { ReportingUpdateReportCategoriesHandler } from './application/update/reporting-update-report-categories.handler.js';
import { ReportingUpdateReportCategoryByIdHandler } from './application/update/reporting-update-report-category-by-id.handler.js';

// 5 - export services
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

/* #region AI customizations */
// Hand-written (not part of the generated arrays): the seeder and the module inject it.
export { ReportingSeedReportCategoriesService } from './application/create/reporting-seed-report-categories.service.js';
/* #endregion AI customizations */

// 6 - export handlers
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
