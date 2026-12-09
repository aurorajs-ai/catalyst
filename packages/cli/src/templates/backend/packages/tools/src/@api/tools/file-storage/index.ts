/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateFileStorageDto } from './dto/tools-create-file-storage.dto.js';
export { ToolsFileStorageDto } from './dto/tools-file-storage.dto.js';
export { ToolsTestConnectionFileStorageDto } from './dto/tools-test-connection-file-storage.dto.js';
export { ToolsTestUnsavedConnectionFileStorageDto } from './dto/tools-test-unsaved-connection-file-storage.dto.js';
export { ToolsUpdateFileStorageByIdDto } from './dto/tools-update-file-storage-by-id.dto.js';
export { ToolsUpdateFileStoragesDto } from './dto/tools-update-file-storages.dto.js';

// 2 - export controllers
export {
  ToolsCreateFileStorageController,
  ToolsDeleteFileStorageByIdController,
  ToolsDeleteFileStoragesController,
  ToolsFindFileStorageByIdController,
  ToolsFindFileStorageController,
  ToolsGetFileStoragesController,
  ToolsGetSecretTemplateFileStorageController,
  ToolsPaginateFileStoragesController,
  ToolsTestConnectionFileStorageController,
  ToolsTestUnsavedConnectionFileStorageController,
  ToolsUpdateFileStorageByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateFileStorageResolver,
  ToolsDeleteFileStorageByIdResolver,
  ToolsDeleteFileStoragesResolver,
  ToolsFindFileStorageByIdResolver,
  ToolsFindFileStorageResolver,
  ToolsGetFileStoragesResolver,
  ToolsGetSecretTemplateFileStorageResolver,
  ToolsPaginateFileStoragesResolver,
  ToolsTestConnectionFileStorageResolver,
  ToolsTestUnsavedConnectionFileStorageResolver,
  ToolsUpdateFileStorageByIdResolver,
};

// 4 - import controllers
import { ToolsCreateFileStorageController } from './controllers/tools-create-file-storage.controller.js';
import { ToolsDeleteFileStorageByIdController } from './controllers/tools-delete-file-storage-by-id.controller.js';
import { ToolsDeleteFileStoragesController } from './controllers/tools-delete-file-storages.controller.js';
import { ToolsFindFileStorageByIdController } from './controllers/tools-find-file-storage-by-id.controller.js';
import { ToolsFindFileStorageController } from './controllers/tools-find-file-storage.controller.js';
import { ToolsGetFileStoragesController } from './controllers/tools-get-file-storages.controller.js';
import { ToolsGetSecretTemplateFileStorageController } from './controllers/tools-get-secret-template-file-storage.controller.js';
import { ToolsPaginateFileStoragesController } from './controllers/tools-paginate-file-storages.controller.js';
import { ToolsTestConnectionFileStorageController } from './controllers/tools-test-connection-file-storage.controller.js';
import { ToolsTestUnsavedConnectionFileStorageController } from './controllers/tools-test-unsaved-connection-file-storage.controller.js';
import { ToolsUpdateFileStorageByIdController } from './controllers/tools-update-file-storage-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateFileStorageResolver } from './resolvers/tools-create-file-storage.resolver.js';
import { ToolsDeleteFileStorageByIdResolver } from './resolvers/tools-delete-file-storage-by-id.resolver.js';
import { ToolsDeleteFileStoragesResolver } from './resolvers/tools-delete-file-storages.resolver.js';
import { ToolsFindFileStorageByIdResolver } from './resolvers/tools-find-file-storage-by-id.resolver.js';
import { ToolsFindFileStorageResolver } from './resolvers/tools-find-file-storage.resolver.js';
import { ToolsGetFileStoragesResolver } from './resolvers/tools-get-file-storages.resolver.js';
import { ToolsGetSecretTemplateFileStorageResolver } from './resolvers/tools-get-secret-template-file-storage.resolver.js';
import { ToolsPaginateFileStoragesResolver } from './resolvers/tools-paginate-file-storages.resolver.js';
import { ToolsTestConnectionFileStorageResolver } from './resolvers/tools-test-connection-file-storage.resolver.js';
import { ToolsTestUnsavedConnectionFileStorageResolver } from './resolvers/tools-test-unsaved-connection-file-storage.resolver.js';
import { ToolsUpdateFileStorageByIdResolver } from './resolvers/tools-update-file-storage-by-id.resolver.js';

export const ToolsFileStorageApiControllers = [
  ToolsCreateFileStorageController,
  ToolsPaginateFileStoragesController,
  ToolsGetFileStoragesController,
  ToolsFindFileStorageByIdController,
  ToolsFindFileStorageController,
  ToolsUpdateFileStorageByIdController,
  ToolsDeleteFileStorageByIdController,
  ToolsDeleteFileStoragesController,
  ToolsTestConnectionFileStorageController,
  ToolsTestUnsavedConnectionFileStorageController,
  ToolsGetSecretTemplateFileStorageController,
];

export const ToolsFileStorageApiResolvers = [
  ToolsCreateFileStorageResolver,
  ToolsPaginateFileStoragesResolver,
  ToolsGetFileStoragesResolver,
  ToolsFindFileStorageByIdResolver,
  ToolsFindFileStorageResolver,
  ToolsUpdateFileStorageByIdResolver,
  ToolsDeleteFileStorageByIdResolver,
  ToolsDeleteFileStoragesResolver,
  ToolsTestConnectionFileStorageResolver,
  ToolsTestUnsavedConnectionFileStorageResolver,
  ToolsGetSecretTemplateFileStorageResolver,
];
