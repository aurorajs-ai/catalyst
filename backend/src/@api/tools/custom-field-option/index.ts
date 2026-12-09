/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldOptionDto } from './dto/tools-create-custom-field-option.dto.js';
export { ToolsCustomFieldOptionDto } from './dto/tools-custom-field-option.dto.js';
export { ToolsUpdateCustomFieldOptionByIdDto } from './dto/tools-update-custom-field-option-by-id.dto.js';
export { ToolsUpdateCustomFieldOptionsDto } from './dto/tools-update-custom-field-options.dto.js';

// 2 - export controllers
export {
  ToolsCreateCustomFieldOptionController,
  ToolsCreateCustomFieldOptionsController,
  ToolsDeleteCustomFieldOptionByIdController,
  ToolsDeleteCustomFieldOptionsController,
  ToolsFindCustomFieldOptionByIdController,
  ToolsFindCustomFieldOptionController,
  ToolsGetCustomFieldOptionsController,
  ToolsPaginateCustomFieldOptionsController,
  ToolsUpdateCustomFieldOptionByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateCustomFieldOptionResolver,
  ToolsCreateCustomFieldOptionsResolver,
  ToolsDeleteCustomFieldOptionByIdResolver,
  ToolsDeleteCustomFieldOptionsResolver,
  ToolsFindCustomFieldOptionByIdResolver,
  ToolsFindCustomFieldOptionResolver,
  ToolsGetCustomFieldOptionsResolver,
  ToolsPaginateCustomFieldOptionsResolver,
  ToolsUpdateCustomFieldOptionByIdResolver,
};

// 4 - import controllers
import { ToolsCreateCustomFieldOptionController } from './controllers/tools-create-custom-field-option.controller.js';
import { ToolsCreateCustomFieldOptionsController } from './controllers/tools-create-custom-field-options.controller.js';
import { ToolsDeleteCustomFieldOptionByIdController } from './controllers/tools-delete-custom-field-option-by-id.controller.js';
import { ToolsDeleteCustomFieldOptionsController } from './controllers/tools-delete-custom-field-options.controller.js';
import { ToolsFindCustomFieldOptionByIdController } from './controllers/tools-find-custom-field-option-by-id.controller.js';
import { ToolsFindCustomFieldOptionController } from './controllers/tools-find-custom-field-option.controller.js';
import { ToolsGetCustomFieldOptionsController } from './controllers/tools-get-custom-field-options.controller.js';
import { ToolsPaginateCustomFieldOptionsController } from './controllers/tools-paginate-custom-field-options.controller.js';
import { ToolsUpdateCustomFieldOptionByIdController } from './controllers/tools-update-custom-field-option-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateCustomFieldOptionResolver } from './resolvers/tools-create-custom-field-option.resolver.js';
import { ToolsCreateCustomFieldOptionsResolver } from './resolvers/tools-create-custom-field-options.resolver.js';
import { ToolsDeleteCustomFieldOptionByIdResolver } from './resolvers/tools-delete-custom-field-option-by-id.resolver.js';
import { ToolsDeleteCustomFieldOptionsResolver } from './resolvers/tools-delete-custom-field-options.resolver.js';
import { ToolsFindCustomFieldOptionByIdResolver } from './resolvers/tools-find-custom-field-option-by-id.resolver.js';
import { ToolsFindCustomFieldOptionResolver } from './resolvers/tools-find-custom-field-option.resolver.js';
import { ToolsGetCustomFieldOptionsResolver } from './resolvers/tools-get-custom-field-options.resolver.js';
import { ToolsPaginateCustomFieldOptionsResolver } from './resolvers/tools-paginate-custom-field-options.resolver.js';
import { ToolsUpdateCustomFieldOptionByIdResolver } from './resolvers/tools-update-custom-field-option-by-id.resolver.js';

export const ToolsCustomFieldOptionApiControllers = [
  ToolsCreateCustomFieldOptionController,
  ToolsCreateCustomFieldOptionsController,
  ToolsPaginateCustomFieldOptionsController,
  ToolsGetCustomFieldOptionsController,
  ToolsFindCustomFieldOptionByIdController,
  ToolsFindCustomFieldOptionController,
  ToolsUpdateCustomFieldOptionByIdController,
  ToolsDeleteCustomFieldOptionByIdController,
  ToolsDeleteCustomFieldOptionsController,
];

export const ToolsCustomFieldOptionApiResolvers = [
  ToolsCreateCustomFieldOptionResolver,
  ToolsCreateCustomFieldOptionsResolver,
  ToolsPaginateCustomFieldOptionsResolver,
  ToolsGetCustomFieldOptionsResolver,
  ToolsFindCustomFieldOptionByIdResolver,
  ToolsFindCustomFieldOptionResolver,
  ToolsUpdateCustomFieldOptionByIdResolver,
  ToolsDeleteCustomFieldOptionByIdResolver,
  ToolsDeleteCustomFieldOptionsResolver,
];
