/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleAgentVersionRepository } from './infrastructure/drizzle/tools-drizzle-agent-version.repository.js';
export { toolsAgentVersionTable } from './infrastructure/drizzle/tools-drizzle-agent-version.schema.js';

// 3 - import services
import { ToolsFindAgentVersionByIdService } from './application/find/tools-find-agent-version-by-id.service.js';
import { ToolsFindAgentVersionService } from './application/find/tools-find-agent-version.service.js';
import { ToolsGetAgentVersionsService } from './application/get/tools-get-agent-versions.service.js';
import { ToolsPaginateAgentVersionsService } from './application/paginate/tools-paginate-agent-versions.service.js';

// 4 - import handlers
import { ToolsActivateAgentVersionHandler } from './application/activate/tools-activate-agent-version.handler.js';
import { ToolsCreateDraftAgentVersionHandler } from './application/create-draft/tools-create-draft-agent-version.handler.js';
import { ToolsDeleteDraftAgentVersionHandler } from './application/delete-draft/tools-delete-draft-agent-version.handler.js';
import { ToolsExportAgentVersionHandler } from './application/export/tools-export-agent-version.handler.js';
import { ToolsFindAgentVersionByIdHandler } from './application/find/tools-find-agent-version-by-id.handler.js';
import { ToolsFindAgentVersionHandler } from './application/find/tools-find-agent-version.handler.js';
import { ToolsGetAgentVersionsHandler } from './application/get/tools-get-agent-versions.handler.js';
import { ToolsImportAgentVersionHandler } from './application/import/tools-import-agent-version.handler.js';
import { ToolsPaginateAgentVersionsHandler } from './application/paginate/tools-paginate-agent-versions.handler.js';
import { ToolsUpdateDraftAgentVersionHandler } from './application/update-draft/tools-update-draft-agent-version.handler.js';

// 5 - export services
export {
  ToolsFindAgentVersionByIdService,
  ToolsFindAgentVersionService,
  ToolsGetAgentVersionsService,
  ToolsPaginateAgentVersionsService,
};

// 6 - export handlers
export {
  ToolsActivateAgentVersionHandler,
  ToolsCreateDraftAgentVersionHandler,
  ToolsDeleteDraftAgentVersionHandler,
  ToolsExportAgentVersionHandler,
  ToolsFindAgentVersionByIdHandler,
  ToolsFindAgentVersionHandler,
  ToolsGetAgentVersionsHandler,
  ToolsImportAgentVersionHandler,
  ToolsPaginateAgentVersionsHandler,
  ToolsUpdateDraftAgentVersionHandler,
};

export const ToolsAgentVersionHandlers = [
  ToolsPaginateAgentVersionsHandler,
  ToolsGetAgentVersionsHandler,
  ToolsFindAgentVersionByIdHandler,
  ToolsFindAgentVersionHandler,
  ToolsCreateDraftAgentVersionHandler,
  ToolsUpdateDraftAgentVersionHandler,
  ToolsActivateAgentVersionHandler,
  ToolsDeleteDraftAgentVersionHandler,
  ToolsExportAgentVersionHandler,
  ToolsImportAgentVersionHandler,
];

export const ToolsAgentVersionServices = [
  ToolsPaginateAgentVersionsService,
  ToolsGetAgentVersionsService,
  ToolsFindAgentVersionService,
  ToolsFindAgentVersionByIdService,
];
