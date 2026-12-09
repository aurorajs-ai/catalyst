/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldDefinitionDto } from './dto/tools-create-custom-field-definition.dto.js';
export { ToolsCustomFieldDefinitionDto } from './dto/tools-custom-field-definition.dto.js';
export { ToolsUpdateCustomFieldDefinitionByIdDto } from './dto/tools-update-custom-field-definition-by-id.dto.js';
export { ToolsUpdateCustomFieldDefinitionsDto } from './dto/tools-update-custom-field-definitions.dto.js';

// 2 - export controllers
export {
  ToolsCreateCustomFieldDefinitionController,
  ToolsCreateCustomFieldDefinitionsController,
  ToolsDeleteCustomFieldDefinitionByIdController,
  ToolsDeleteCustomFieldDefinitionsController,
  ToolsFindCustomFieldDefinitionByIdController,
  ToolsFindCustomFieldDefinitionController,
  ToolsGetCustomFieldDefinitionsController,
  ToolsPaginateCustomFieldDefinitionsController,
  ToolsUpdateCustomFieldDefinitionByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateCustomFieldDefinitionResolver,
  ToolsCreateCustomFieldDefinitionsResolver,
  ToolsDeleteCustomFieldDefinitionByIdResolver,
  ToolsDeleteCustomFieldDefinitionsResolver,
  ToolsFindCustomFieldDefinitionByIdResolver,
  ToolsFindCustomFieldDefinitionResolver,
  ToolsGetCustomFieldDefinitionsResolver,
  ToolsPaginateCustomFieldDefinitionsResolver,
  ToolsUpdateCustomFieldDefinitionByIdResolver,
};

// 4 - import controllers
import { ToolsCreateCustomFieldDefinitionController } from './controllers/tools-create-custom-field-definition.controller.js';
import { ToolsCreateCustomFieldDefinitionsController } from './controllers/tools-create-custom-field-definitions.controller.js';
import { ToolsDeleteCustomFieldDefinitionByIdController } from './controllers/tools-delete-custom-field-definition-by-id.controller.js';
import { ToolsDeleteCustomFieldDefinitionsController } from './controllers/tools-delete-custom-field-definitions.controller.js';
import { ToolsFindCustomFieldDefinitionByIdController } from './controllers/tools-find-custom-field-definition-by-id.controller.js';
import { ToolsFindCustomFieldDefinitionController } from './controllers/tools-find-custom-field-definition.controller.js';
import { ToolsGetCustomFieldDefinitionsController } from './controllers/tools-get-custom-field-definitions.controller.js';
import { ToolsPaginateCustomFieldDefinitionsController } from './controllers/tools-paginate-custom-field-definitions.controller.js';
import { ToolsUpdateCustomFieldDefinitionByIdController } from './controllers/tools-update-custom-field-definition-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateCustomFieldDefinitionResolver } from './resolvers/tools-create-custom-field-definition.resolver.js';
import { ToolsCreateCustomFieldDefinitionsResolver } from './resolvers/tools-create-custom-field-definitions.resolver.js';
import { ToolsDeleteCustomFieldDefinitionByIdResolver } from './resolvers/tools-delete-custom-field-definition-by-id.resolver.js';
import { ToolsDeleteCustomFieldDefinitionsResolver } from './resolvers/tools-delete-custom-field-definitions.resolver.js';
import { ToolsFindCustomFieldDefinitionByIdResolver } from './resolvers/tools-find-custom-field-definition-by-id.resolver.js';
import { ToolsFindCustomFieldDefinitionResolver } from './resolvers/tools-find-custom-field-definition.resolver.js';
import { ToolsGetCustomFieldDefinitionsResolver } from './resolvers/tools-get-custom-field-definitions.resolver.js';
import { ToolsPaginateCustomFieldDefinitionsResolver } from './resolvers/tools-paginate-custom-field-definitions.resolver.js';
import { ToolsUpdateCustomFieldDefinitionByIdResolver } from './resolvers/tools-update-custom-field-definition-by-id.resolver.js';

export const ToolsCustomFieldDefinitionApiControllers = [
  ToolsCreateCustomFieldDefinitionController,
  ToolsCreateCustomFieldDefinitionsController,
  ToolsPaginateCustomFieldDefinitionsController,
  ToolsGetCustomFieldDefinitionsController,
  ToolsFindCustomFieldDefinitionByIdController,
  ToolsFindCustomFieldDefinitionController,
  ToolsUpdateCustomFieldDefinitionByIdController,
  ToolsDeleteCustomFieldDefinitionByIdController,
  ToolsDeleteCustomFieldDefinitionsController,
];

export const ToolsCustomFieldDefinitionApiResolvers = [
  ToolsCreateCustomFieldDefinitionResolver,
  ToolsCreateCustomFieldDefinitionsResolver,
  ToolsPaginateCustomFieldDefinitionsResolver,
  ToolsGetCustomFieldDefinitionsResolver,
  ToolsFindCustomFieldDefinitionByIdResolver,
  ToolsFindCustomFieldDefinitionResolver,
  ToolsUpdateCustomFieldDefinitionByIdResolver,
  ToolsDeleteCustomFieldDefinitionByIdResolver,
  ToolsDeleteCustomFieldDefinitionsResolver,
];
