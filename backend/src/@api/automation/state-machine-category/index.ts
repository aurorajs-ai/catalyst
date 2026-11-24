/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
// 1 - export DTOs
export { AutomationStateMachineCategoryDto } from './dto/automation-state-machine-category.dto.js';
export { AutomationUpdateStateMachineCategoriesDto } from './dto/automation-update-state-machine-categories.dto.js';
export { AutomationUpdateStateMachineCategoryByIdDto } from './dto/automation-update-state-machine-category-by-id.dto.js';

// 2 - export controllers
export {
  AutomationFindStateMachineCategoryByIdController,
  AutomationFindStateMachineCategoryController,
  AutomationGetStateMachineCategoriesController,
  AutomationPaginateStateMachineCategoriesController,
  AutomationUpdateStateMachineCategoryByIdController,
};

// 3 - export resolvers
export {
  AutomationFindStateMachineCategoryByIdResolver,
  AutomationFindStateMachineCategoryResolver,
  AutomationGetStateMachineCategoriesResolver,
  AutomationPaginateStateMachineCategoriesResolver,
  AutomationUpdateStateMachineCategoryByIdResolver,
};

// 4 - import controllers
import { AutomationFindStateMachineCategoryByIdController } from './controllers/automation-find-state-machine-category-by-id.controller.js';
import { AutomationFindStateMachineCategoryController } from './controllers/automation-find-state-machine-category.controller.js';
import { AutomationGetStateMachineCategoriesController } from './controllers/automation-get-state-machine-categories.controller.js';
import { AutomationPaginateStateMachineCategoriesController } from './controllers/automation-paginate-state-machine-categories.controller.js';
import { AutomationUpdateStateMachineCategoryByIdController } from './controllers/automation-update-state-machine-category-by-id.controller.js';

// 5 - import resolvers
import { AutomationFindStateMachineCategoryByIdResolver } from './resolvers/automation-find-state-machine-category-by-id.resolver.js';
import { AutomationFindStateMachineCategoryResolver } from './resolvers/automation-find-state-machine-category.resolver.js';
import { AutomationGetStateMachineCategoriesResolver } from './resolvers/automation-get-state-machine-categories.resolver.js';
import { AutomationPaginateStateMachineCategoriesResolver } from './resolvers/automation-paginate-state-machine-categories.resolver.js';
import { AutomationUpdateStateMachineCategoryByIdResolver } from './resolvers/automation-update-state-machine-category-by-id.resolver.js';

export const AutomationStateMachineCategoryApiControllers = [
  AutomationPaginateStateMachineCategoriesController,
  AutomationGetStateMachineCategoriesController,
  AutomationFindStateMachineCategoryByIdController,
  AutomationFindStateMachineCategoryController,
  AutomationUpdateStateMachineCategoryByIdController,
];

export const AutomationStateMachineCategoryApiResolvers = [
  AutomationPaginateStateMachineCategoriesResolver,
  AutomationGetStateMachineCategoriesResolver,
  AutomationFindStateMachineCategoryByIdResolver,
  AutomationFindStateMachineCategoryResolver,
  AutomationUpdateStateMachineCategoryByIdResolver,
];
