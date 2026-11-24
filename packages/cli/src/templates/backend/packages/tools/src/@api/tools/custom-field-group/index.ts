/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldGroupDto } from './dto/tools-create-custom-field-group.dto.js';
export { ToolsCustomFieldGroupDto } from './dto/tools-custom-field-group.dto.js';
export { ToolsUpdateCustomFieldGroupByIdDto } from './dto/tools-update-custom-field-group-by-id.dto.js';
export { ToolsUpdateCustomFieldGroupsDto } from './dto/tools-update-custom-field-groups.dto.js';

// 2 - export controllers
export {
  ToolsCreateCustomFieldGroupController,
  ToolsCreateCustomFieldGroupsController,
  ToolsDeleteCustomFieldGroupByIdController,
  ToolsDeleteCustomFieldGroupsController,
  ToolsFindCustomFieldGroupByIdController,
  ToolsFindCustomFieldGroupController,
  ToolsGetCustomFieldGroupsController,
  ToolsPaginateCustomFieldGroupsController,
  ToolsUpdateCustomFieldGroupByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateCustomFieldGroupResolver,
  ToolsCreateCustomFieldGroupsResolver,
  ToolsDeleteCustomFieldGroupByIdResolver,
  ToolsDeleteCustomFieldGroupsResolver,
  ToolsFindCustomFieldGroupByIdResolver,
  ToolsFindCustomFieldGroupResolver,
  ToolsGetCustomFieldGroupsResolver,
  ToolsPaginateCustomFieldGroupsResolver,
  ToolsUpdateCustomFieldGroupByIdResolver,
};

// 4 - import controllers
import { ToolsCreateCustomFieldGroupController } from './controllers/tools-create-custom-field-group.controller.js';
import { ToolsCreateCustomFieldGroupsController } from './controllers/tools-create-custom-field-groups.controller.js';
import { ToolsDeleteCustomFieldGroupByIdController } from './controllers/tools-delete-custom-field-group-by-id.controller.js';
import { ToolsDeleteCustomFieldGroupsController } from './controllers/tools-delete-custom-field-groups.controller.js';
import { ToolsFindCustomFieldGroupByIdController } from './controllers/tools-find-custom-field-group-by-id.controller.js';
import { ToolsFindCustomFieldGroupController } from './controllers/tools-find-custom-field-group.controller.js';
import { ToolsGetCustomFieldGroupsController } from './controllers/tools-get-custom-field-groups.controller.js';
import { ToolsPaginateCustomFieldGroupsController } from './controllers/tools-paginate-custom-field-groups.controller.js';
import { ToolsUpdateCustomFieldGroupByIdController } from './controllers/tools-update-custom-field-group-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateCustomFieldGroupResolver } from './resolvers/tools-create-custom-field-group.resolver.js';
import { ToolsCreateCustomFieldGroupsResolver } from './resolvers/tools-create-custom-field-groups.resolver.js';
import { ToolsDeleteCustomFieldGroupByIdResolver } from './resolvers/tools-delete-custom-field-group-by-id.resolver.js';
import { ToolsDeleteCustomFieldGroupsResolver } from './resolvers/tools-delete-custom-field-groups.resolver.js';
import { ToolsFindCustomFieldGroupByIdResolver } from './resolvers/tools-find-custom-field-group-by-id.resolver.js';
import { ToolsFindCustomFieldGroupResolver } from './resolvers/tools-find-custom-field-group.resolver.js';
import { ToolsGetCustomFieldGroupsResolver } from './resolvers/tools-get-custom-field-groups.resolver.js';
import { ToolsPaginateCustomFieldGroupsResolver } from './resolvers/tools-paginate-custom-field-groups.resolver.js';
import { ToolsUpdateCustomFieldGroupByIdResolver } from './resolvers/tools-update-custom-field-group-by-id.resolver.js';

export const ToolsCustomFieldGroupApiControllers = [
  ToolsCreateCustomFieldGroupController,
  ToolsCreateCustomFieldGroupsController,
  ToolsPaginateCustomFieldGroupsController,
  ToolsGetCustomFieldGroupsController,
  ToolsFindCustomFieldGroupByIdController,
  ToolsFindCustomFieldGroupController,
  ToolsUpdateCustomFieldGroupByIdController,
  ToolsDeleteCustomFieldGroupByIdController,
  ToolsDeleteCustomFieldGroupsController,
];

export const ToolsCustomFieldGroupApiResolvers = [
  ToolsCreateCustomFieldGroupResolver,
  ToolsCreateCustomFieldGroupsResolver,
  ToolsPaginateCustomFieldGroupsResolver,
  ToolsGetCustomFieldGroupsResolver,
  ToolsFindCustomFieldGroupByIdResolver,
  ToolsFindCustomFieldGroupResolver,
  ToolsUpdateCustomFieldGroupByIdResolver,
  ToolsDeleteCustomFieldGroupByIdResolver,
  ToolsDeleteCustomFieldGroupsResolver,
];
