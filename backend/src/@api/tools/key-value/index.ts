/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateKeyValueDto } from './dto/tools-create-key-value.dto.js';
export { ToolsKeyValueDto } from './dto/tools-key-value.dto.js';
export { ToolsUpdateKeyValueByIdDto } from './dto/tools-update-key-value-by-id.dto.js';
export { ToolsUpdateKeyValuesDto } from './dto/tools-update-key-values.dto.js';

// 2 - export controllers
export {
  ToolsCreateKeyValueController,
  ToolsCreateKeyValuesController,
  ToolsDeleteKeyValueByIdController,
  ToolsDeleteKeyValuesController,
  ToolsFindKeyValueByIdController,
  ToolsFindKeyValueController,
  ToolsGetKeyValuesController,
  ToolsPaginateKeyValuesController,
  ToolsUpdateKeyValueByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateKeyValueResolver,
  ToolsCreateKeyValuesResolver,
  ToolsDeleteKeyValueByIdResolver,
  ToolsDeleteKeyValuesResolver,
  ToolsFindKeyValueByIdResolver,
  ToolsFindKeyValueResolver,
  ToolsGetKeyValuesResolver,
  ToolsPaginateKeyValuesResolver,
  ToolsUpdateKeyValueByIdResolver,
};

// 4 - import controllers
import { ToolsCreateKeyValueController } from './controllers/tools-create-key-value.controller.js';
import { ToolsCreateKeyValuesController } from './controllers/tools-create-key-values.controller.js';
import { ToolsDeleteKeyValueByIdController } from './controllers/tools-delete-key-value-by-id.controller.js';
import { ToolsDeleteKeyValuesController } from './controllers/tools-delete-key-values.controller.js';
import { ToolsFindKeyValueByIdController } from './controllers/tools-find-key-value-by-id.controller.js';
import { ToolsFindKeyValueController } from './controllers/tools-find-key-value.controller.js';
import { ToolsGetKeyValuesController } from './controllers/tools-get-key-values.controller.js';
import { ToolsPaginateKeyValuesController } from './controllers/tools-paginate-key-values.controller.js';
import { ToolsUpdateKeyValueByIdController } from './controllers/tools-update-key-value-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateKeyValueResolver } from './resolvers/tools-create-key-value.resolver.js';
import { ToolsCreateKeyValuesResolver } from './resolvers/tools-create-key-values.resolver.js';
import { ToolsDeleteKeyValueByIdResolver } from './resolvers/tools-delete-key-value-by-id.resolver.js';
import { ToolsDeleteKeyValuesResolver } from './resolvers/tools-delete-key-values.resolver.js';
import { ToolsFindKeyValueByIdResolver } from './resolvers/tools-find-key-value-by-id.resolver.js';
import { ToolsFindKeyValueResolver } from './resolvers/tools-find-key-value.resolver.js';
import { ToolsGetKeyValuesResolver } from './resolvers/tools-get-key-values.resolver.js';
import { ToolsPaginateKeyValuesResolver } from './resolvers/tools-paginate-key-values.resolver.js';
import { ToolsUpdateKeyValueByIdResolver } from './resolvers/tools-update-key-value-by-id.resolver.js';

export const ToolsKeyValueApiControllers = [
  ToolsCreateKeyValueController,
  ToolsCreateKeyValuesController,
  ToolsPaginateKeyValuesController,
  ToolsGetKeyValuesController,
  ToolsFindKeyValueByIdController,
  ToolsFindKeyValueController,
  ToolsUpdateKeyValueByIdController,
  ToolsDeleteKeyValueByIdController,
  ToolsDeleteKeyValuesController,
];

export const ToolsKeyValueApiResolvers = [
  ToolsCreateKeyValueResolver,
  ToolsCreateKeyValuesResolver,
  ToolsPaginateKeyValuesResolver,
  ToolsGetKeyValuesResolver,
  ToolsFindKeyValueByIdResolver,
  ToolsFindKeyValueResolver,
  ToolsUpdateKeyValueByIdResolver,
  ToolsDeleteKeyValueByIdResolver,
  ToolsDeleteKeyValuesResolver,
];
