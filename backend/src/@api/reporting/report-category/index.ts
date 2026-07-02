/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
// 1 - export DTOs
export { ReportingCreateReportCategoryDto } from './dto/reporting-create-report-category.dto';
export { ReportingReportCategoryDto } from './dto/reporting-report-category.dto';
export { ReportingUpdateReportCategoriesDto } from './dto/reporting-update-report-categories.dto';
export { ReportingUpdateReportCategoryByIdDto } from './dto/reporting-update-report-category-by-id.dto';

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
import { ReportingCreateReportCategoryController } from './controllers/reporting-create-report-category.controller';
import { ReportingDeleteReportCategoriesController } from './controllers/reporting-delete-report-categories.controller';
import { ReportingDeleteReportCategoryByIdController } from './controllers/reporting-delete-report-category-by-id.controller';
import { ReportingFindReportCategoryByIdController } from './controllers/reporting-find-report-category-by-id.controller';
import { ReportingFindReportCategoryController } from './controllers/reporting-find-report-category.controller';
import { ReportingGetReportCategoriesController } from './controllers/reporting-get-report-categories.controller';
import { ReportingPaginateReportCategoriesController } from './controllers/reporting-paginate-report-categories.controller';
import { ReportingUpdateReportCategoriesController } from './controllers/reporting-update-report-categories.controller';
import { ReportingUpdateReportCategoryByIdController } from './controllers/reporting-update-report-category-by-id.controller';

// 5 - import resolvers
import { ReportingCreateReportCategoryResolver } from './resolvers/reporting-create-report-category.resolver';
import { ReportingDeleteReportCategoriesResolver } from './resolvers/reporting-delete-report-categories.resolver';
import { ReportingDeleteReportCategoryByIdResolver } from './resolvers/reporting-delete-report-category-by-id.resolver';
import { ReportingFindReportCategoryByIdResolver } from './resolvers/reporting-find-report-category-by-id.resolver';
import { ReportingFindReportCategoryResolver } from './resolvers/reporting-find-report-category.resolver';
import { ReportingGetReportCategoriesResolver } from './resolvers/reporting-get-report-categories.resolver';
import { ReportingPaginateReportCategoriesResolver } from './resolvers/reporting-paginate-report-categories.resolver';
import { ReportingUpdateReportCategoriesResolver } from './resolvers/reporting-update-report-categories.resolver';
import { ReportingUpdateReportCategoryByIdResolver } from './resolvers/reporting-update-report-category-by-id.resolver';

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
