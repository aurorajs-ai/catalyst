/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ToolsDrizzleCustomFieldGroupRepository } from './infrastructure/drizzle/tools-drizzle-custom-field-group.repository';
export { toolsCustomFieldGroupTable } from './infrastructure/drizzle/tools-drizzle-custom-field-group.schema';

// 3 - import services
import { ToolsCreateCustomFieldGroupService } from './application/create/tools-create-custom-field-group.service';
import { ToolsCreateCustomFieldGroupsService } from './application/create/tools-create-custom-field-groups.service';
import { ToolsDeleteCustomFieldGroupByIdService } from './application/delete/tools-delete-custom-field-group-by-id.service';
import { ToolsDeleteCustomFieldGroupsService } from './application/delete/tools-delete-custom-field-groups.service';
import { ToolsFindCustomFieldGroupByIdService } from './application/find/tools-find-custom-field-group-by-id.service';
import { ToolsFindCustomFieldGroupService } from './application/find/tools-find-custom-field-group.service';
import { ToolsGetCustomFieldGroupsService } from './application/get/tools-get-custom-field-groups.service';
import { ToolsPaginateCustomFieldGroupsService } from './application/paginate/tools-paginate-custom-field-groups.service';
import { ToolsUpdateCustomFieldGroupByIdService } from './application/update/tools-update-custom-field-group-by-id.service';

// 4 - import handlers
import { ToolsCreateCustomFieldGroupHandler } from './application/create/tools-create-custom-field-group.handler';
import { ToolsCreateCustomFieldGroupsHandler } from './application/create/tools-create-custom-field-groups.handler';
import { ToolsDeleteCustomFieldGroupByIdHandler } from './application/delete/tools-delete-custom-field-group-by-id.handler';
import { ToolsDeleteCustomFieldGroupsHandler } from './application/delete/tools-delete-custom-field-groups.handler';
import { ToolsFindCustomFieldGroupByIdHandler } from './application/find/tools-find-custom-field-group-by-id.handler';
import { ToolsFindCustomFieldGroupHandler } from './application/find/tools-find-custom-field-group.handler';
import { ToolsGetCustomFieldGroupsHandler } from './application/get/tools-get-custom-field-groups.handler';
import { ToolsPaginateCustomFieldGroupsHandler } from './application/paginate/tools-paginate-custom-field-groups.handler';
import { ToolsUpdateCustomFieldGroupByIdHandler } from './application/update/tools-update-custom-field-group-by-id.handler';

// 5 - export services
export {
  ToolsCreateCustomFieldGroupService,
  ToolsCreateCustomFieldGroupsService,
  ToolsDeleteCustomFieldGroupByIdService,
  ToolsDeleteCustomFieldGroupsService,
  ToolsFindCustomFieldGroupByIdService,
  ToolsFindCustomFieldGroupService,
  ToolsGetCustomFieldGroupsService,
  ToolsPaginateCustomFieldGroupsService,
  ToolsUpdateCustomFieldGroupByIdService,
};

// 6 - export handlers
export {
  ToolsCreateCustomFieldGroupHandler,
  ToolsCreateCustomFieldGroupsHandler,
  ToolsDeleteCustomFieldGroupByIdHandler,
  ToolsDeleteCustomFieldGroupsHandler,
  ToolsFindCustomFieldGroupByIdHandler,
  ToolsFindCustomFieldGroupHandler,
  ToolsGetCustomFieldGroupsHandler,
  ToolsPaginateCustomFieldGroupsHandler,
  ToolsUpdateCustomFieldGroupByIdHandler,
};

export const ToolsCustomFieldGroupHandlers = [
  ToolsCreateCustomFieldGroupHandler,
  ToolsCreateCustomFieldGroupsHandler,
  ToolsPaginateCustomFieldGroupsHandler,
  ToolsGetCustomFieldGroupsHandler,
  ToolsFindCustomFieldGroupByIdHandler,
  ToolsFindCustomFieldGroupHandler,
  ToolsUpdateCustomFieldGroupByIdHandler,
  ToolsDeleteCustomFieldGroupByIdHandler,
  ToolsDeleteCustomFieldGroupsHandler,
];

export const ToolsCustomFieldGroupServices = [
  ToolsCreateCustomFieldGroupService,
  ToolsCreateCustomFieldGroupsService,
  ToolsPaginateCustomFieldGroupsService,
  ToolsGetCustomFieldGroupsService,
  ToolsFindCustomFieldGroupService,
  ToolsFindCustomFieldGroupByIdService,
  ToolsUpdateCustomFieldGroupByIdService,
  ToolsDeleteCustomFieldGroupByIdService,
  ToolsDeleteCustomFieldGroupsService,
];
