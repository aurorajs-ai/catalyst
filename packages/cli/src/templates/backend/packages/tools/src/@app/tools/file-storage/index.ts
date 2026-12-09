/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  ToolsCreateFileStoragePayload,
  ToolsUpdateFileStorageByIdPayload,
  ToolsUpdateFileStoragesPayload,
} from './application/tools-file-storage.payload-types.js';
export { ToolsDrizzleFileStorageRepository } from './infrastructure/drizzle/tools-drizzle-file-storage.repository.js';
export { toolsFileStorageTable } from './infrastructure/drizzle/tools-drizzle-file-storage.schema.js';

// 3 - import services
import { ToolsCreateFileStorageService } from './application/create/tools-create-file-storage.service.js';
import { ToolsDeleteFileStorageByIdService } from './application/delete/tools-delete-file-storage-by-id.service.js';
import { ToolsDeleteFileStoragesService } from './application/delete/tools-delete-file-storages.service.js';
import { ToolsFindFileStorageByIdService } from './application/find/tools-find-file-storage-by-id.service.js';
import { ToolsFindFileStorageService } from './application/find/tools-find-file-storage.service.js';
import { ToolsGetFileStoragesService } from './application/get/tools-get-file-storages.service.js';
import { ToolsPaginateFileStoragesService } from './application/paginate/tools-paginate-file-storages.service.js';
import { ToolsUpdateFileStorageByIdService } from './application/update/tools-update-file-storage-by-id.service.js';

// 4 - import handlers
import { ToolsCreateFileStorageHandler } from './application/create/tools-create-file-storage.handler.js';
import { ToolsDeleteFileStorageByIdHandler } from './application/delete/tools-delete-file-storage-by-id.handler.js';
import { ToolsDeleteFileStoragesHandler } from './application/delete/tools-delete-file-storages.handler.js';
import { ToolsFindFileStorageByIdHandler } from './application/find/tools-find-file-storage-by-id.handler.js';
import { ToolsFindFileStorageHandler } from './application/find/tools-find-file-storage.handler.js';
import { ToolsGetSecretTemplateFileStorageHandler } from './application/get-secret-template/tools-get-secret-template-file-storage.handler.js';
import { ToolsGetFileStoragesHandler } from './application/get/tools-get-file-storages.handler.js';
import { ToolsPaginateFileStoragesHandler } from './application/paginate/tools-paginate-file-storages.handler.js';
import { ToolsTestConnectionFileStorageHandler } from './application/test-connection/tools-test-connection-file-storage.handler.js';
import { ToolsTestUnsavedConnectionFileStorageHandler } from './application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.js';
import { ToolsUpdateFileStorageByIdHandler } from './application/update/tools-update-file-storage-by-id.handler.js';

// 5 - export services
export {
  ToolsCreateFileStorageService,
  ToolsDeleteFileStorageByIdService,
  ToolsDeleteFileStoragesService,
  ToolsFindFileStorageByIdService,
  ToolsFindFileStorageService,
  ToolsGetFileStoragesService,
  ToolsPaginateFileStoragesService,
  ToolsUpdateFileStorageByIdService,
};

// 6 - export handlers
export {
  ToolsCreateFileStorageHandler,
  ToolsDeleteFileStorageByIdHandler,
  ToolsDeleteFileStoragesHandler,
  ToolsFindFileStorageByIdHandler,
  ToolsFindFileStorageHandler,
  ToolsGetFileStoragesHandler,
  ToolsGetSecretTemplateFileStorageHandler,
  ToolsPaginateFileStoragesHandler,
  ToolsTestConnectionFileStorageHandler,
  ToolsTestUnsavedConnectionFileStorageHandler,
  ToolsUpdateFileStorageByIdHandler,
};

export const ToolsFileStorageHandlers = [
  ToolsCreateFileStorageHandler,
  ToolsPaginateFileStoragesHandler,
  ToolsGetFileStoragesHandler,
  ToolsFindFileStorageByIdHandler,
  ToolsFindFileStorageHandler,
  ToolsUpdateFileStorageByIdHandler,
  ToolsDeleteFileStorageByIdHandler,
  ToolsDeleteFileStoragesHandler,
  ToolsTestConnectionFileStorageHandler,
  ToolsTestUnsavedConnectionFileStorageHandler,
  ToolsGetSecretTemplateFileStorageHandler,
];

export const ToolsFileStorageServices = [
  ToolsCreateFileStorageService,
  ToolsPaginateFileStoragesService,
  ToolsGetFileStoragesService,
  ToolsFindFileStorageService,
  ToolsFindFileStorageByIdService,
  ToolsUpdateFileStorageByIdService,
  ToolsDeleteFileStorageByIdService,
  ToolsDeleteFileStoragesService,
];
