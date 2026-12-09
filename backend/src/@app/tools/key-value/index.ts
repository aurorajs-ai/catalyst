/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleKeyValueRepository } from './infrastructure/drizzle/tools-drizzle-key-value.repository.js';
export { toolsKeyValueTable } from './infrastructure/drizzle/tools-drizzle-key-value.schema.js';

// 3 - import services
import { ToolsCreateKeyValueService } from './application/create/tools-create-key-value.service.js';
import { ToolsCreateKeyValuesService } from './application/create/tools-create-key-values.service.js';
import { ToolsDeleteKeyValueByIdService } from './application/delete/tools-delete-key-value-by-id.service.js';
import { ToolsDeleteKeyValuesService } from './application/delete/tools-delete-key-values.service.js';
import { ToolsFindKeyValueByIdService } from './application/find/tools-find-key-value-by-id.service.js';
import { ToolsFindKeyValueService } from './application/find/tools-find-key-value.service.js';
import { ToolsGetKeyValuesService } from './application/get/tools-get-key-values.service.js';
import { ToolsPaginateKeyValuesService } from './application/paginate/tools-paginate-key-values.service.js';
import { ToolsUpdateKeyValueByIdService } from './application/update/tools-update-key-value-by-id.service.js';

// 4 - import handlers
import { ToolsCreateKeyValueHandler } from './application/create/tools-create-key-value.handler.js';
import { ToolsCreateKeyValuesHandler } from './application/create/tools-create-key-values.handler.js';
import { ToolsDeleteKeyValueByIdHandler } from './application/delete/tools-delete-key-value-by-id.handler.js';
import { ToolsDeleteKeyValuesHandler } from './application/delete/tools-delete-key-values.handler.js';
import { ToolsFindKeyValueByIdHandler } from './application/find/tools-find-key-value-by-id.handler.js';
import { ToolsFindKeyValueHandler } from './application/find/tools-find-key-value.handler.js';
import { ToolsGetKeyValuesHandler } from './application/get/tools-get-key-values.handler.js';
import { ToolsPaginateKeyValuesHandler } from './application/paginate/tools-paginate-key-values.handler.js';
import { ToolsUpdateKeyValueByIdHandler } from './application/update/tools-update-key-value-by-id.handler.js';

export const ToolsKeyValueHandlers = [
  ToolsCreateKeyValueHandler,
  ToolsCreateKeyValuesHandler,
  ToolsPaginateKeyValuesHandler,
  ToolsGetKeyValuesHandler,
  ToolsFindKeyValueByIdHandler,
  ToolsFindKeyValueHandler,
  ToolsUpdateKeyValueByIdHandler,
  ToolsDeleteKeyValueByIdHandler,
  ToolsDeleteKeyValuesHandler,
];

export const ToolsKeyValueServices = [
  ToolsCreateKeyValueService,
  ToolsCreateKeyValuesService,
  ToolsPaginateKeyValuesService,
  ToolsGetKeyValuesService,
  ToolsFindKeyValueService,
  ToolsFindKeyValueByIdService,
  ToolsUpdateKeyValueByIdService,
  ToolsDeleteKeyValueByIdService,
  ToolsDeleteKeyValuesService,
];
// 5 - export services
export {
  ToolsCreateKeyValueService,
  ToolsCreateKeyValuesService,
  ToolsDeleteKeyValueByIdService,
  ToolsDeleteKeyValuesService,
  ToolsFindKeyValueByIdService,
  ToolsFindKeyValueService,
  ToolsGetKeyValuesService,
  ToolsPaginateKeyValuesService,
  ToolsUpdateKeyValueByIdService,
};

// 6 - export handlers
export {
  ToolsCreateKeyValueHandler,
  ToolsCreateKeyValuesHandler,
  ToolsDeleteKeyValueByIdHandler,
  ToolsDeleteKeyValuesHandler,
  ToolsFindKeyValueByIdHandler,
  ToolsFindKeyValueHandler,
  ToolsGetKeyValuesHandler,
  ToolsPaginateKeyValuesHandler,
  ToolsUpdateKeyValueByIdHandler,
};

