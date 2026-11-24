/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleStateMachineCategoryRepository } from './infrastructure/drizzle/automation-drizzle-state-machine-category.repository.js';
export { automationStateMachineCategoryTable } from './infrastructure/drizzle/automation-drizzle-state-machine-category.schema.js';

// 3 - import services
import { AutomationCreateStateMachineCategoryService } from './application/create/automation-create-state-machine-category.service.js';
import { AutomationFindStateMachineCategoryByIdService } from './application/find/automation-find-state-machine-category-by-id.service.js';
import { AutomationFindStateMachineCategoryService } from './application/find/automation-find-state-machine-category.service.js';
import { AutomationGetStateMachineCategoriesService } from './application/get/automation-get-state-machine-categories.service.js';
import { AutomationPaginateStateMachineCategoriesService } from './application/paginate/automation-paginate-state-machine-categories.service.js';
import { AutomationUpdateStateMachineCategoryByIdService } from './application/update/automation-update-state-machine-category-by-id.service.js';

// 4 - import handlers
import { AutomationCreateStateMachineCategoryHandler } from './application/create/automation-create-state-machine-category.handler.js';
import { AutomationFindStateMachineCategoryByIdHandler } from './application/find/automation-find-state-machine-category-by-id.handler.js';
import { AutomationFindStateMachineCategoryHandler } from './application/find/automation-find-state-machine-category.handler.js';
import { AutomationGetStateMachineCategoriesHandler } from './application/get/automation-get-state-machine-categories.handler.js';
import { AutomationPaginateStateMachineCategoriesHandler } from './application/paginate/automation-paginate-state-machine-categories.handler.js';
import { AutomationUpdateStateMachineCategoryByIdHandler } from './application/update/automation-update-state-machine-category-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateStateMachineCategoryService,
  AutomationFindStateMachineCategoryByIdService,
  AutomationFindStateMachineCategoryService,
  AutomationGetStateMachineCategoriesService,
  AutomationPaginateStateMachineCategoriesService,
  AutomationUpdateStateMachineCategoryByIdService,
};

// 6 - export handlers
export {
  AutomationCreateStateMachineCategoryHandler,
  AutomationFindStateMachineCategoryByIdHandler,
  AutomationFindStateMachineCategoryHandler,
  AutomationGetStateMachineCategoriesHandler,
  AutomationPaginateStateMachineCategoriesHandler,
  AutomationUpdateStateMachineCategoryByIdHandler,
};

export const AutomationStateMachineCategoryHandlers = [
  AutomationCreateStateMachineCategoryHandler,
  AutomationPaginateStateMachineCategoriesHandler,
  AutomationGetStateMachineCategoriesHandler,
  AutomationFindStateMachineCategoryByIdHandler,
  AutomationFindStateMachineCategoryHandler,
  AutomationUpdateStateMachineCategoryByIdHandler,
];

export const AutomationStateMachineCategoryServices = [
  AutomationCreateStateMachineCategoryService,
  AutomationPaginateStateMachineCategoriesService,
  AutomationGetStateMachineCategoriesService,
  AutomationFindStateMachineCategoryService,
  AutomationFindStateMachineCategoryByIdService,
  AutomationUpdateStateMachineCategoryByIdService,
];
