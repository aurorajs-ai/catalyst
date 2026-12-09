/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportCategoryDto } from './dto/reporting-create-report-category.dto.js';
export { ReportingReportCategoryDto } from './dto/reporting-report-category.dto.js';
export { ReportingUpdateReportCategoriesDto } from './dto/reporting-update-report-categories.dto.js';
export { ReportingUpdateReportCategoryByIdDto } from './dto/reporting-update-report-category-by-id.dto.js';

// 2 - export controllers
export {
  ReportingCreateReportCategoryController,
  ReportingDeleteReportCategoriesController,
  ReportingDeleteReportCategoryByIdController,
  ReportingFindReportCategoryByIdController,
  ReportingFindReportCategoryController,
  ReportingGetReportCategoriesController,
  ReportingPaginateReportCategoriesController,
  ReportingUpdateReportCategoriesController,
  ReportingUpdateReportCategoryByIdController,
};

// 3 - export resolvers
export {
  ReportingCreateReportCategoryResolver,
  ReportingDeleteReportCategoriesResolver,
  ReportingDeleteReportCategoryByIdResolver,
  ReportingFindReportCategoryByIdResolver,
  ReportingFindReportCategoryResolver,
  ReportingGetReportCategoriesResolver,
  ReportingPaginateReportCategoriesResolver,
  ReportingUpdateReportCategoriesResolver,
  ReportingUpdateReportCategoryByIdResolver,
};

// 4 - import controllers
import { ReportingCreateReportCategoryController } from './controllers/reporting-create-report-category.controller.js';
import { ReportingDeleteReportCategoriesController } from './controllers/reporting-delete-report-categories.controller.js';
import { ReportingDeleteReportCategoryByIdController } from './controllers/reporting-delete-report-category-by-id.controller.js';
import { ReportingFindReportCategoryByIdController } from './controllers/reporting-find-report-category-by-id.controller.js';
import { ReportingFindReportCategoryController } from './controllers/reporting-find-report-category.controller.js';
import { ReportingGetReportCategoriesController } from './controllers/reporting-get-report-categories.controller.js';
import { ReportingPaginateReportCategoriesController } from './controllers/reporting-paginate-report-categories.controller.js';
import { ReportingUpdateReportCategoriesController } from './controllers/reporting-update-report-categories.controller.js';
import { ReportingUpdateReportCategoryByIdController } from './controllers/reporting-update-report-category-by-id.controller.js';

// 5 - import resolvers
import { ReportingCreateReportCategoryResolver } from './resolvers/reporting-create-report-category.resolver.js';
import { ReportingDeleteReportCategoriesResolver } from './resolvers/reporting-delete-report-categories.resolver.js';
import { ReportingDeleteReportCategoryByIdResolver } from './resolvers/reporting-delete-report-category-by-id.resolver.js';
import { ReportingFindReportCategoryByIdResolver } from './resolvers/reporting-find-report-category-by-id.resolver.js';
import { ReportingFindReportCategoryResolver } from './resolvers/reporting-find-report-category.resolver.js';
import { ReportingGetReportCategoriesResolver } from './resolvers/reporting-get-report-categories.resolver.js';
import { ReportingPaginateReportCategoriesResolver } from './resolvers/reporting-paginate-report-categories.resolver.js';
import { ReportingUpdateReportCategoriesResolver } from './resolvers/reporting-update-report-categories.resolver.js';
import { ReportingUpdateReportCategoryByIdResolver } from './resolvers/reporting-update-report-category-by-id.resolver.js';

export const ReportingReportCategoryApiControllers = [
  ReportingCreateReportCategoryController,
  ReportingPaginateReportCategoriesController,
  ReportingGetReportCategoriesController,
  ReportingFindReportCategoryByIdController,
  ReportingFindReportCategoryController,
  ReportingUpdateReportCategoryByIdController,
  ReportingUpdateReportCategoriesController,
  ReportingDeleteReportCategoryByIdController,
  ReportingDeleteReportCategoriesController,
];

export const ReportingReportCategoryApiResolvers = [
  ReportingCreateReportCategoryResolver,
  ReportingPaginateReportCategoriesResolver,
  ReportingGetReportCategoriesResolver,
  ReportingFindReportCategoryByIdResolver,
  ReportingFindReportCategoryResolver,
  ReportingUpdateReportCategoryByIdResolver,
  ReportingUpdateReportCategoriesResolver,
  ReportingDeleteReportCategoryByIdResolver,
  ReportingDeleteReportCategoriesResolver,
];
