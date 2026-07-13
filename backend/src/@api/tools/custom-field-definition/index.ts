/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldDefinitionDto } from './dto/tools-create-custom-field-definition.dto';
export { ToolsCustomFieldDefinitionDto } from './dto/tools-custom-field-definition.dto';
export { ToolsUpdateCustomFieldDefinitionByIdDto } from './dto/tools-update-custom-field-definition-by-id.dto';
export { ToolsUpdateCustomFieldDefinitionsDto } from './dto/tools-update-custom-field-definitions.dto';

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
import { ToolsCreateCustomFieldDefinitionController } from './controllers/tools-create-custom-field-definition.controller';
import { ToolsCreateCustomFieldDefinitionsController } from './controllers/tools-create-custom-field-definitions.controller';
import { ToolsDeleteCustomFieldDefinitionByIdController } from './controllers/tools-delete-custom-field-definition-by-id.controller';
import { ToolsDeleteCustomFieldDefinitionsController } from './controllers/tools-delete-custom-field-definitions.controller';
import { ToolsFindCustomFieldDefinitionByIdController } from './controllers/tools-find-custom-field-definition-by-id.controller';
import { ToolsFindCustomFieldDefinitionController } from './controllers/tools-find-custom-field-definition.controller';
import { ToolsGetCustomFieldDefinitionsController } from './controllers/tools-get-custom-field-definitions.controller';
import { ToolsPaginateCustomFieldDefinitionsController } from './controllers/tools-paginate-custom-field-definitions.controller';
import { ToolsUpdateCustomFieldDefinitionByIdController } from './controllers/tools-update-custom-field-definition-by-id.controller';

// 5 - import resolvers
import { ToolsCreateCustomFieldDefinitionResolver } from './resolvers/tools-create-custom-field-definition.resolver';
import { ToolsCreateCustomFieldDefinitionsResolver } from './resolvers/tools-create-custom-field-definitions.resolver';
import { ToolsDeleteCustomFieldDefinitionByIdResolver } from './resolvers/tools-delete-custom-field-definition-by-id.resolver';
import { ToolsDeleteCustomFieldDefinitionsResolver } from './resolvers/tools-delete-custom-field-definitions.resolver';
import { ToolsFindCustomFieldDefinitionByIdResolver } from './resolvers/tools-find-custom-field-definition-by-id.resolver';
import { ToolsFindCustomFieldDefinitionResolver } from './resolvers/tools-find-custom-field-definition.resolver';
import { ToolsGetCustomFieldDefinitionsResolver } from './resolvers/tools-get-custom-field-definitions.resolver';
import { ToolsPaginateCustomFieldDefinitionsResolver } from './resolvers/tools-paginate-custom-field-definitions.resolver';
import { ToolsUpdateCustomFieldDefinitionByIdResolver } from './resolvers/tools-update-custom-field-definition-by-id.resolver';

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
