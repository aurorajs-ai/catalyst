/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldOptionDto } from './dto/tools-create-custom-field-option.dto';
export { ToolsCustomFieldOptionDto } from './dto/tools-custom-field-option.dto';
export { ToolsUpdateCustomFieldOptionByIdDto } from './dto/tools-update-custom-field-option-by-id.dto';
export { ToolsUpdateCustomFieldOptionsDto } from './dto/tools-update-custom-field-options.dto';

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
import { ToolsCreateCustomFieldOptionController } from './controllers/tools-create-custom-field-option.controller';
import { ToolsCreateCustomFieldOptionsController } from './controllers/tools-create-custom-field-options.controller';
import { ToolsDeleteCustomFieldOptionByIdController } from './controllers/tools-delete-custom-field-option-by-id.controller';
import { ToolsDeleteCustomFieldOptionsController } from './controllers/tools-delete-custom-field-options.controller';
import { ToolsFindCustomFieldOptionByIdController } from './controllers/tools-find-custom-field-option-by-id.controller';
import { ToolsFindCustomFieldOptionController } from './controllers/tools-find-custom-field-option.controller';
import { ToolsGetCustomFieldOptionsController } from './controllers/tools-get-custom-field-options.controller';
import { ToolsPaginateCustomFieldOptionsController } from './controllers/tools-paginate-custom-field-options.controller';
import { ToolsUpdateCustomFieldOptionByIdController } from './controllers/tools-update-custom-field-option-by-id.controller';

// 5 - import resolvers
import { ToolsCreateCustomFieldOptionResolver } from './resolvers/tools-create-custom-field-option.resolver';
import { ToolsCreateCustomFieldOptionsResolver } from './resolvers/tools-create-custom-field-options.resolver';
import { ToolsDeleteCustomFieldOptionByIdResolver } from './resolvers/tools-delete-custom-field-option-by-id.resolver';
import { ToolsDeleteCustomFieldOptionsResolver } from './resolvers/tools-delete-custom-field-options.resolver';
import { ToolsFindCustomFieldOptionByIdResolver } from './resolvers/tools-find-custom-field-option-by-id.resolver';
import { ToolsFindCustomFieldOptionResolver } from './resolvers/tools-find-custom-field-option.resolver';
import { ToolsGetCustomFieldOptionsResolver } from './resolvers/tools-get-custom-field-options.resolver';
import { ToolsPaginateCustomFieldOptionsResolver } from './resolvers/tools-paginate-custom-field-options.resolver';
import { ToolsUpdateCustomFieldOptionByIdResolver } from './resolvers/tools-update-custom-field-option-by-id.resolver';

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
