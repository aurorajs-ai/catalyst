/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleCustomFieldOptionRepository } from './infrastructure/drizzle/tools-drizzle-custom-field-option.repository.js';
export { toolsCustomFieldOptionTable } from './infrastructure/drizzle/tools-drizzle-custom-field-option.schema.js';

// 3 - import services
import { ToolsCreateCustomFieldOptionService } from './application/create/tools-create-custom-field-option.service.js';
import { ToolsCreateCustomFieldOptionsService } from './application/create/tools-create-custom-field-options.service.js';
import { ToolsDeleteCustomFieldOptionByIdService } from './application/delete/tools-delete-custom-field-option-by-id.service.js';
import { ToolsDeleteCustomFieldOptionsService } from './application/delete/tools-delete-custom-field-options.service.js';
import { ToolsFindCustomFieldOptionByIdService } from './application/find/tools-find-custom-field-option-by-id.service.js';
import { ToolsFindCustomFieldOptionService } from './application/find/tools-find-custom-field-option.service.js';
import { ToolsGetCustomFieldOptionsService } from './application/get/tools-get-custom-field-options.service.js';
import { ToolsPaginateCustomFieldOptionsService } from './application/paginate/tools-paginate-custom-field-options.service.js';
import { ToolsUpdateCustomFieldOptionByIdService } from './application/update/tools-update-custom-field-option-by-id.service.js';

// 4 - import handlers
import { ToolsCreateCustomFieldOptionHandler } from './application/create/tools-create-custom-field-option.handler.js';
import { ToolsCreateCustomFieldOptionsHandler } from './application/create/tools-create-custom-field-options.handler.js';
import { ToolsDeleteCustomFieldOptionByIdHandler } from './application/delete/tools-delete-custom-field-option-by-id.handler.js';
import { ToolsDeleteCustomFieldOptionsHandler } from './application/delete/tools-delete-custom-field-options.handler.js';
import { ToolsFindCustomFieldOptionByIdHandler } from './application/find/tools-find-custom-field-option-by-id.handler.js';
import { ToolsFindCustomFieldOptionHandler } from './application/find/tools-find-custom-field-option.handler.js';
import { ToolsGetCustomFieldOptionsHandler } from './application/get/tools-get-custom-field-options.handler.js';
import { ToolsPaginateCustomFieldOptionsHandler } from './application/paginate/tools-paginate-custom-field-options.handler.js';
import { ToolsUpdateCustomFieldOptionByIdHandler } from './application/update/tools-update-custom-field-option-by-id.handler.js';

// 5 - export services
export {
  ToolsCreateCustomFieldOptionService,
  ToolsCreateCustomFieldOptionsService,
  ToolsDeleteCustomFieldOptionByIdService,
  ToolsDeleteCustomFieldOptionsService,
  ToolsFindCustomFieldOptionByIdService,
  ToolsFindCustomFieldOptionService,
  ToolsGetCustomFieldOptionsService,
  ToolsPaginateCustomFieldOptionsService,
  ToolsUpdateCustomFieldOptionByIdService,
};

// 6 - export handlers
export {
  ToolsCreateCustomFieldOptionHandler,
  ToolsCreateCustomFieldOptionsHandler,
  ToolsDeleteCustomFieldOptionByIdHandler,
  ToolsDeleteCustomFieldOptionsHandler,
  ToolsFindCustomFieldOptionByIdHandler,
  ToolsFindCustomFieldOptionHandler,
  ToolsGetCustomFieldOptionsHandler,
  ToolsPaginateCustomFieldOptionsHandler,
  ToolsUpdateCustomFieldOptionByIdHandler,
};

export const ToolsCustomFieldOptionHandlers = [
  ToolsCreateCustomFieldOptionHandler,
  ToolsCreateCustomFieldOptionsHandler,
  ToolsPaginateCustomFieldOptionsHandler,
  ToolsGetCustomFieldOptionsHandler,
  ToolsFindCustomFieldOptionByIdHandler,
  ToolsFindCustomFieldOptionHandler,
  ToolsUpdateCustomFieldOptionByIdHandler,
  ToolsDeleteCustomFieldOptionByIdHandler,
  ToolsDeleteCustomFieldOptionsHandler,
];

export const ToolsCustomFieldOptionServices = [
  ToolsCreateCustomFieldOptionService,
  ToolsCreateCustomFieldOptionsService,
  ToolsPaginateCustomFieldOptionsService,
  ToolsGetCustomFieldOptionsService,
  ToolsFindCustomFieldOptionService,
  ToolsFindCustomFieldOptionByIdService,
  ToolsUpdateCustomFieldOptionByIdService,
  ToolsDeleteCustomFieldOptionByIdService,
  ToolsDeleteCustomFieldOptionsService,
];
