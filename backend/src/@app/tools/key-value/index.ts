/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ToolsKeyValueModel } from './infrastructure/sequelize/tools-sequelize-key-value.model';
export { ToolsSequelizeKeyValueRepository } from './infrastructure/sequelize/tools-sequelize-key-value.repository';

// 3 - export services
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

// 4 - export handlers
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

// 5 - import services
import { ToolsCreateKeyValueService } from './application/create/tools-create-key-value.service';
import { ToolsCreateKeyValuesService } from './application/create/tools-create-key-values.service';
import { ToolsDeleteKeyValueByIdService } from './application/delete/tools-delete-key-value-by-id.service';
import { ToolsDeleteKeyValuesService } from './application/delete/tools-delete-key-values.service';
import { ToolsFindKeyValueByIdService } from './application/find/tools-find-key-value-by-id.service';
import { ToolsFindKeyValueService } from './application/find/tools-find-key-value.service';
import { ToolsGetKeyValuesService } from './application/get/tools-get-key-values.service';
import { ToolsPaginateKeyValuesService } from './application/paginate/tools-paginate-key-values.service';
import { ToolsUpdateKeyValueByIdService } from './application/update/tools-update-key-value-by-id.service';

// 6 - import handlers
import { ToolsCreateKeyValueHandler } from './application/create/tools-create-key-value.handler';
import { ToolsCreateKeyValuesHandler } from './application/create/tools-create-key-values.handler';
import { ToolsDeleteKeyValueByIdHandler } from './application/delete/tools-delete-key-value-by-id.handler';
import { ToolsDeleteKeyValuesHandler } from './application/delete/tools-delete-key-values.handler';
import { ToolsFindKeyValueByIdHandler } from './application/find/tools-find-key-value-by-id.handler';
import { ToolsFindKeyValueHandler } from './application/find/tools-find-key-value.handler';
import { ToolsGetKeyValuesHandler } from './application/get/tools-get-key-values.handler';
import { ToolsPaginateKeyValuesHandler } from './application/paginate/tools-paginate-key-values.handler';
import { ToolsUpdateKeyValueByIdHandler } from './application/update/tools-update-key-value-by-id.handler';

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
