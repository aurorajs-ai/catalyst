/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateKeyValueDto } from './dto/tools-create-key-value.dto';
export { ToolsKeyValueDto } from './dto/tools-key-value.dto';
export { ToolsUpdateKeyValueByIdDto } from './dto/tools-update-key-value-by-id.dto';
export { ToolsUpdateKeyValuesDto } from './dto/tools-update-key-values.dto';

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
import { ToolsCreateKeyValueController } from './controllers/tools-create-key-value.controller';
import { ToolsCreateKeyValuesController } from './controllers/tools-create-key-values.controller';
import { ToolsDeleteKeyValueByIdController } from './controllers/tools-delete-key-value-by-id.controller';
import { ToolsDeleteKeyValuesController } from './controllers/tools-delete-key-values.controller';
import { ToolsFindKeyValueByIdController } from './controllers/tools-find-key-value-by-id.controller';
import { ToolsFindKeyValueController } from './controllers/tools-find-key-value.controller';
import { ToolsGetKeyValuesController } from './controllers/tools-get-key-values.controller';
import { ToolsPaginateKeyValuesController } from './controllers/tools-paginate-key-values.controller';
import { ToolsUpdateKeyValueByIdController } from './controllers/tools-update-key-value-by-id.controller';

// 5 - import resolvers
import { ToolsCreateKeyValueResolver } from './resolvers/tools-create-key-value.resolver';
import { ToolsCreateKeyValuesResolver } from './resolvers/tools-create-key-values.resolver';
import { ToolsDeleteKeyValueByIdResolver } from './resolvers/tools-delete-key-value-by-id.resolver';
import { ToolsDeleteKeyValuesResolver } from './resolvers/tools-delete-key-values.resolver';
import { ToolsFindKeyValueByIdResolver } from './resolvers/tools-find-key-value-by-id.resolver';
import { ToolsFindKeyValueResolver } from './resolvers/tools-find-key-value.resolver';
import { ToolsGetKeyValuesResolver } from './resolvers/tools-get-key-values.resolver';
import { ToolsPaginateKeyValuesResolver } from './resolvers/tools-paginate-key-values.resolver';
import { ToolsUpdateKeyValueByIdResolver } from './resolvers/tools-update-key-value-by-id.resolver';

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
