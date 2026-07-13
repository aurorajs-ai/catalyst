/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldGroupEntityDto } from './dto/tools-create-custom-field-group-entity.dto';
export { ToolsCustomFieldGroupEntityDto } from './dto/tools-custom-field-group-entity.dto';
export { ToolsUpdateCustomFieldGroupEntitiesDto } from './dto/tools-update-custom-field-group-entities.dto';
export { ToolsUpdateCustomFieldGroupEntityByIdDto } from './dto/tools-update-custom-field-group-entity-by-id.dto';

// 2 - export controllers
export {
  ToolsCreateCustomFieldGroupEntitiesController,
  ToolsCreateCustomFieldGroupEntityController,
  ToolsDeleteCustomFieldGroupEntitiesController,
  ToolsDeleteCustomFieldGroupEntityByIdController,
  ToolsFindCustomFieldGroupEntityByIdController,
  ToolsFindCustomFieldGroupEntityController,
  ToolsGetCustomFieldGroupEntitiesController,
  ToolsPaginateCustomFieldGroupEntitiesController,
  ToolsUpdateCustomFieldGroupEntityByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateCustomFieldGroupEntitiesResolver,
  ToolsCreateCustomFieldGroupEntityResolver,
  ToolsDeleteCustomFieldGroupEntitiesResolver,
  ToolsDeleteCustomFieldGroupEntityByIdResolver,
  ToolsFindCustomFieldGroupEntityByIdResolver,
  ToolsFindCustomFieldGroupEntityResolver,
  ToolsGetCustomFieldGroupEntitiesResolver,
  ToolsPaginateCustomFieldGroupEntitiesResolver,
  ToolsUpdateCustomFieldGroupEntityByIdResolver,
};

// 4 - import controllers
import { ToolsCreateCustomFieldGroupEntitiesController } from './controllers/tools-create-custom-field-group-entities.controller';
import { ToolsCreateCustomFieldGroupEntityController } from './controllers/tools-create-custom-field-group-entity.controller';
import { ToolsDeleteCustomFieldGroupEntitiesController } from './controllers/tools-delete-custom-field-group-entities.controller';
import { ToolsDeleteCustomFieldGroupEntityByIdController } from './controllers/tools-delete-custom-field-group-entity-by-id.controller';
import { ToolsFindCustomFieldGroupEntityByIdController } from './controllers/tools-find-custom-field-group-entity-by-id.controller';
import { ToolsFindCustomFieldGroupEntityController } from './controllers/tools-find-custom-field-group-entity.controller';
import { ToolsGetCustomFieldGroupEntitiesController } from './controllers/tools-get-custom-field-group-entities.controller';
import { ToolsPaginateCustomFieldGroupEntitiesController } from './controllers/tools-paginate-custom-field-group-entities.controller';
import { ToolsUpdateCustomFieldGroupEntityByIdController } from './controllers/tools-update-custom-field-group-entity-by-id.controller';

// 5 - import resolvers
import { ToolsCreateCustomFieldGroupEntitiesResolver } from './resolvers/tools-create-custom-field-group-entities.resolver';
import { ToolsCreateCustomFieldGroupEntityResolver } from './resolvers/tools-create-custom-field-group-entity.resolver';
import { ToolsDeleteCustomFieldGroupEntitiesResolver } from './resolvers/tools-delete-custom-field-group-entities.resolver';
import { ToolsDeleteCustomFieldGroupEntityByIdResolver } from './resolvers/tools-delete-custom-field-group-entity-by-id.resolver';
import { ToolsFindCustomFieldGroupEntityByIdResolver } from './resolvers/tools-find-custom-field-group-entity-by-id.resolver';
import { ToolsFindCustomFieldGroupEntityResolver } from './resolvers/tools-find-custom-field-group-entity.resolver';
import { ToolsGetCustomFieldGroupEntitiesResolver } from './resolvers/tools-get-custom-field-group-entities.resolver';
import { ToolsPaginateCustomFieldGroupEntitiesResolver } from './resolvers/tools-paginate-custom-field-group-entities.resolver';
import { ToolsUpdateCustomFieldGroupEntityByIdResolver } from './resolvers/tools-update-custom-field-group-entity-by-id.resolver';

export const ToolsCustomFieldGroupEntityApiControllers = [
  ToolsCreateCustomFieldGroupEntityController,
  ToolsCreateCustomFieldGroupEntitiesController,
  ToolsPaginateCustomFieldGroupEntitiesController,
  ToolsGetCustomFieldGroupEntitiesController,
  ToolsFindCustomFieldGroupEntityByIdController,
  ToolsFindCustomFieldGroupEntityController,
  ToolsUpdateCustomFieldGroupEntityByIdController,
  ToolsDeleteCustomFieldGroupEntityByIdController,
  ToolsDeleteCustomFieldGroupEntitiesController,
];

export const ToolsCustomFieldGroupEntityApiResolvers = [
  ToolsCreateCustomFieldGroupEntityResolver,
  ToolsCreateCustomFieldGroupEntitiesResolver,
  ToolsPaginateCustomFieldGroupEntitiesResolver,
  ToolsGetCustomFieldGroupEntitiesResolver,
  ToolsFindCustomFieldGroupEntityByIdResolver,
  ToolsFindCustomFieldGroupEntityResolver,
  ToolsUpdateCustomFieldGroupEntityByIdResolver,
  ToolsDeleteCustomFieldGroupEntityByIdResolver,
  ToolsDeleteCustomFieldGroupEntitiesResolver,
];
