/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleCustomFieldGroupRepository } from './infrastructure/drizzle/tools-drizzle-custom-field-group.repository.js';
export { toolsCustomFieldGroupTable } from './infrastructure/drizzle/tools-drizzle-custom-field-group.schema.js';

// 3 - import services
import { ToolsCreateCustomFieldGroupService } from './application/create/tools-create-custom-field-group.service.js';
import { ToolsCreateCustomFieldGroupsService } from './application/create/tools-create-custom-field-groups.service.js';
import { ToolsDeleteCustomFieldGroupByIdService } from './application/delete/tools-delete-custom-field-group-by-id.service.js';
import { ToolsDeleteCustomFieldGroupsService } from './application/delete/tools-delete-custom-field-groups.service.js';
import { ToolsFindCustomFieldGroupByIdService } from './application/find/tools-find-custom-field-group-by-id.service.js';
import { ToolsFindCustomFieldGroupService } from './application/find/tools-find-custom-field-group.service.js';
import { ToolsGetCustomFieldGroupsService } from './application/get/tools-get-custom-field-groups.service.js';
import { ToolsPaginateCustomFieldGroupsService } from './application/paginate/tools-paginate-custom-field-groups.service.js';
import { ToolsUpdateCustomFieldGroupByIdService } from './application/update/tools-update-custom-field-group-by-id.service.js';

// 4 - import handlers
import { ToolsCreateCustomFieldGroupHandler } from './application/create/tools-create-custom-field-group.handler.js';
import { ToolsCreateCustomFieldGroupsHandler } from './application/create/tools-create-custom-field-groups.handler.js';
import { ToolsDeleteCustomFieldGroupByIdHandler } from './application/delete/tools-delete-custom-field-group-by-id.handler.js';
import { ToolsDeleteCustomFieldGroupsHandler } from './application/delete/tools-delete-custom-field-groups.handler.js';
import { ToolsFindCustomFieldGroupByIdHandler } from './application/find/tools-find-custom-field-group-by-id.handler.js';
import { ToolsFindCustomFieldGroupHandler } from './application/find/tools-find-custom-field-group.handler.js';
import { ToolsGetCustomFieldGroupsHandler } from './application/get/tools-get-custom-field-groups.handler.js';
import { ToolsPaginateCustomFieldGroupsHandler } from './application/paginate/tools-paginate-custom-field-groups.handler.js';
import { ToolsUpdateCustomFieldGroupByIdHandler } from './application/update/tools-update-custom-field-group-by-id.handler.js';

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
