/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateCustomFieldGroupDto } from './dto/tools-create-custom-field-group.dto';
export { ToolsCustomFieldGroupDto } from './dto/tools-custom-field-group.dto';
export { ToolsUpdateCustomFieldGroupByIdDto } from './dto/tools-update-custom-field-group-by-id.dto';
export { ToolsUpdateCustomFieldGroupsDto } from './dto/tools-update-custom-field-groups.dto';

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
import { ToolsCreateCustomFieldGroupController } from './controllers/tools-create-custom-field-group.controller';
import { ToolsCreateCustomFieldGroupsController } from './controllers/tools-create-custom-field-groups.controller';
import { ToolsDeleteCustomFieldGroupByIdController } from './controllers/tools-delete-custom-field-group-by-id.controller';
import { ToolsDeleteCustomFieldGroupsController } from './controllers/tools-delete-custom-field-groups.controller';
import { ToolsFindCustomFieldGroupByIdController } from './controllers/tools-find-custom-field-group-by-id.controller';
import { ToolsFindCustomFieldGroupController } from './controllers/tools-find-custom-field-group.controller';
import { ToolsGetCustomFieldGroupsController } from './controllers/tools-get-custom-field-groups.controller';
import { ToolsPaginateCustomFieldGroupsController } from './controllers/tools-paginate-custom-field-groups.controller';
import { ToolsUpdateCustomFieldGroupByIdController } from './controllers/tools-update-custom-field-group-by-id.controller';

// 5 - import resolvers
import { ToolsCreateCustomFieldGroupResolver } from './resolvers/tools-create-custom-field-group.resolver';
import { ToolsCreateCustomFieldGroupsResolver } from './resolvers/tools-create-custom-field-groups.resolver';
import { ToolsDeleteCustomFieldGroupByIdResolver } from './resolvers/tools-delete-custom-field-group-by-id.resolver';
import { ToolsDeleteCustomFieldGroupsResolver } from './resolvers/tools-delete-custom-field-groups.resolver';
import { ToolsFindCustomFieldGroupByIdResolver } from './resolvers/tools-find-custom-field-group-by-id.resolver';
import { ToolsFindCustomFieldGroupResolver } from './resolvers/tools-find-custom-field-group.resolver';
import { ToolsGetCustomFieldGroupsResolver } from './resolvers/tools-get-custom-field-groups.resolver';
import { ToolsPaginateCustomFieldGroupsResolver } from './resolvers/tools-paginate-custom-field-groups.resolver';
import { ToolsUpdateCustomFieldGroupByIdResolver } from './resolvers/tools-update-custom-field-group-by-id.resolver';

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
