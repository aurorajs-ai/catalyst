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
  ReportingCountReportCategoryService,
  ReportingCreateReportCategoriesService,
  ReportingCreateReportCategoryService,
  ReportingDeleteReportCategoriesService,
  ReportingDeleteReportCategoryByIdService,
  ReportingFindReportCategoryByIdService,
  ReportingFindReportCategoryService,
  ReportingGetRawReportCategoriesService,
  ReportingGetReportCategoriesService,
  ReportingMaxReportCategoryService,
  ReportingMinReportCategoryService,
  ReportingPaginateReportCategoriesService,
  ReportingSumReportCategoryService,
  ReportingUpdateAndIncrementReportCategoriesService,
  ReportingUpdateReportCategoriesService,
  ReportingUpdateReportCategoryByIdService,
  ReportingUpsertReportCategoryService,
};

// 4 - export handlers
export {
  ReportingCountReportCategoryHandler,
  ReportingCreateReportCategoriesHandler,
  ReportingCreateReportCategoryHandler,
  ReportingDeleteReportCategoriesHandler,
  ReportingDeleteReportCategoryByIdHandler,
  ReportingFindReportCategoryByIdHandler,
  ReportingFindReportCategoryHandler,
  ReportingGetRawReportCategoriesHandler,
  ReportingGetReportCategoriesHandler,
  ReportingMaxReportCategoryHandler,
  ReportingMinReportCategoryHandler,
  ReportingPaginateReportCategoriesHandler,
  ReportingSumReportCategoryHandler,
  ReportingUpdateReportCategoriesHandler,
  ReportingUpdateReportCategoryByIdHandler,
  ReportingUpsertReportCategoryHandler,
};

// 5 - import services
import { ReportingCountReportCategoryService } from './application/count/reporting-count-report-category.service';
import { ReportingCreateReportCategoriesService } from './application/create/reporting-create-report-categories.service';
import { ReportingCreateReportCategoryService } from './application/create/reporting-create-report-category.service';
import { ReportingDeleteReportCategoriesService } from './application/delete/reporting-delete-report-categories.service';
import { ReportingDeleteReportCategoryByIdService } from './application/delete/reporting-delete-report-category-by-id.service';
import { ReportingFindReportCategoryByIdService } from './application/find/reporting-find-report-category-by-id.service';
import { ReportingFindReportCategoryService } from './application/find/reporting-find-report-category.service';
import { ReportingGetRawReportCategoriesService } from './application/get/reporting-get-raw-report-categories.service';
import { ReportingGetReportCategoriesService } from './application/get/reporting-get-report-categories.service';
import { ReportingMaxReportCategoryService } from './application/max/reporting-max-report-category.service';
import { ReportingMinReportCategoryService } from './application/min/reporting-min-report-category.service';
import { ReportingPaginateReportCategoriesService } from './application/paginate/reporting-paginate-report-categories.service';
import { ReportingSumReportCategoryService } from './application/sum/reporting-sum-report-category.service';
import { ReportingUpdateAndIncrementReportCategoriesService } from './application/update/reporting-update-and-increment-report-categories.service';
import { ReportingUpdateReportCategoriesService } from './application/update/reporting-update-report-categories.service';
import { ReportingUpdateReportCategoryByIdService } from './application/update/reporting-update-report-category-by-id.service';
import { ReportingUpsertReportCategoryService } from './application/upsert/reporting-upsert-report-category.service';

// 6 - import handlers
import { ReportingCountReportCategoryHandler } from './application/count/reporting-count-report-category.handler';
import { ReportingCreateReportCategoriesHandler } from './application/create/reporting-create-report-categories.handler';
import { ReportingCreateReportCategoryHandler } from './application/create/reporting-create-report-category.handler';
import { ReportingDeleteReportCategoriesHandler } from './application/delete/reporting-delete-report-categories.handler';
import { ReportingDeleteReportCategoryByIdHandler } from './application/delete/reporting-delete-report-category-by-id.handler';
import { ReportingFindReportCategoryByIdHandler } from './application/find/reporting-find-report-category-by-id.handler';
import { ReportingFindReportCategoryHandler } from './application/find/reporting-find-report-category.handler';
import { ReportingGetRawReportCategoriesHandler } from './application/get/reporting-get-raw-report-categories.handler';
import { ReportingGetReportCategoriesHandler } from './application/get/reporting-get-report-categories.handler';
import { ReportingMaxReportCategoryHandler } from './application/max/reporting-max-report-category.handler';
import { ReportingMinReportCategoryHandler } from './application/min/reporting-min-report-category.handler';
import { ReportingPaginateReportCategoriesHandler } from './application/paginate/reporting-paginate-report-categories.handler';
import { ReportingSumReportCategoryHandler } from './application/sum/reporting-sum-report-category.handler';
import { ReportingUpdateReportCategoriesHandler } from './application/update/reporting-update-report-categories.handler';
import { ReportingUpdateReportCategoryByIdHandler } from './application/update/reporting-update-report-category-by-id.handler';
import { ReportingUpsertReportCategoryHandler } from './application/upsert/reporting-upsert-report-category.handler';

export const ReportingReportCategoryHandlers = [
  ReportingCountReportCategoryHandler,
  ReportingCreateReportCategoryHandler,
  ReportingCreateReportCategoriesHandler,
  ReportingPaginateReportCategoriesHandler,
  ReportingGetReportCategoriesHandler,
  ReportingGetRawReportCategoriesHandler,
  ReportingFindReportCategoryByIdHandler,
  ReportingFindReportCategoryHandler,
  ReportingMaxReportCategoryHandler,
  ReportingMinReportCategoryHandler,
  ReportingSumReportCategoryHandler,
  ReportingUpdateReportCategoryByIdHandler,
  ReportingUpdateReportCategoriesHandler,
  ReportingUpsertReportCategoryHandler,
  ReportingDeleteReportCategoryByIdHandler,
  ReportingDeleteReportCategoriesHandler,
];

export const ReportingReportCategoryServices = [
  ReportingCreateReportCategoryService,
  ReportingCreateReportCategoriesService,
  ReportingPaginateReportCategoriesService,
  ReportingGetReportCategoriesService,
  ReportingFindReportCategoryService,
  ReportingFindReportCategoryByIdService,
  ReportingGetRawReportCategoriesService,
  ReportingCountReportCategoryService,
  ReportingMaxReportCategoryService,
  ReportingMinReportCategoryService,
  ReportingSumReportCategoryService,
  ReportingUpdateReportCategoryByIdService,
  ReportingUpdateReportCategoriesService,
  ReportingUpdateAndIncrementReportCategoriesService,
  ReportingUpsertReportCategoryService,
  ReportingDeleteReportCategoryByIdService,
  ReportingDeleteReportCategoriesService,
];
