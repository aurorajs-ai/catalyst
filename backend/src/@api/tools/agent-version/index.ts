/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentVersionDto } from './dto/tools-agent-version.dto.js';
export { ToolsUpdateAgentVersionByIdDto } from './dto/tools-update-agent-version-by-id.dto.js';
export { ToolsUpdateAgentVersionsDto } from './dto/tools-update-agent-versions.dto.js';

export { ToolsActivateAgentVersionDto } from './dto/tools-activate-agent-version.dto.js';
export { ToolsAgentVersionFileDto } from './dto/tools-agent-version-file.dto.js';
export { ToolsCreateDraftAgentVersionDto } from './dto/tools-create-draft-agent-version.dto.js';
export { ToolsImportAgentVersionDto } from './dto/tools-import-agent-version.dto.js';
export { ToolsUpdateDraftAgentVersionDto } from './dto/tools-update-draft-agent-version.dto.js';

// 2 - export controllers
export {
  ToolsActivateAgentVersionController,
  ToolsCreateDraftAgentVersionController,
  ToolsDeleteDraftAgentVersionController,
  ToolsExportAgentVersionController,
  ToolsFindAgentVersionByIdController,
  ToolsFindAgentVersionController,
  ToolsGetAgentVersionsController,
  ToolsImportAgentVersionController,
  ToolsPaginateAgentVersionsController,
  ToolsUpdateDraftAgentVersionController,
};

// 3 - export resolvers
export {
  ToolsActivateAgentVersionResolver,
  ToolsCreateDraftAgentVersionResolver,
  ToolsDeleteDraftAgentVersionResolver,
  ToolsExportAgentVersionResolver,
  ToolsFindAgentVersionByIdResolver,
  ToolsFindAgentVersionResolver,
  ToolsGetAgentVersionsResolver,
  ToolsImportAgentVersionResolver,
  ToolsPaginateAgentVersionsResolver,
  ToolsUpdateDraftAgentVersionResolver,
};

// 4 - import controllers
import { ToolsActivateAgentVersionController } from './controllers/tools-activate-agent-version.controller.js';
import { ToolsCreateDraftAgentVersionController } from './controllers/tools-create-draft-agent-version.controller.js';
import { ToolsDeleteDraftAgentVersionController } from './controllers/tools-delete-draft-agent-version.controller.js';
import { ToolsExportAgentVersionController } from './controllers/tools-export-agent-version.controller.js';
import { ToolsFindAgentVersionByIdController } from './controllers/tools-find-agent-version-by-id.controller.js';
import { ToolsFindAgentVersionController } from './controllers/tools-find-agent-version.controller.js';
import { ToolsGetAgentVersionsController } from './controllers/tools-get-agent-versions.controller.js';
import { ToolsImportAgentVersionController } from './controllers/tools-import-agent-version.controller.js';
import { ToolsPaginateAgentVersionsController } from './controllers/tools-paginate-agent-versions.controller.js';
import { ToolsUpdateDraftAgentVersionController } from './controllers/tools-update-draft-agent-version.controller.js';

// 5 - import resolvers
import { ToolsActivateAgentVersionResolver } from './resolvers/tools-activate-agent-version.resolver.js';
import { ToolsCreateDraftAgentVersionResolver } from './resolvers/tools-create-draft-agent-version.resolver.js';
import { ToolsDeleteDraftAgentVersionResolver } from './resolvers/tools-delete-draft-agent-version.resolver.js';
import { ToolsExportAgentVersionResolver } from './resolvers/tools-export-agent-version.resolver.js';
import { ToolsFindAgentVersionByIdResolver } from './resolvers/tools-find-agent-version-by-id.resolver.js';
import { ToolsFindAgentVersionResolver } from './resolvers/tools-find-agent-version.resolver.js';
import { ToolsGetAgentVersionsResolver } from './resolvers/tools-get-agent-versions.resolver.js';
import { ToolsImportAgentVersionResolver } from './resolvers/tools-import-agent-version.resolver.js';
import { ToolsPaginateAgentVersionsResolver } from './resolvers/tools-paginate-agent-versions.resolver.js';
import { ToolsUpdateDraftAgentVersionResolver } from './resolvers/tools-update-draft-agent-version.resolver.js';

export const ToolsAgentVersionApiControllers = [
  ToolsPaginateAgentVersionsController,
  ToolsGetAgentVersionsController,
  ToolsFindAgentVersionByIdController,
  ToolsFindAgentVersionController,
  ToolsCreateDraftAgentVersionController,
  ToolsUpdateDraftAgentVersionController,
  ToolsActivateAgentVersionController,
  ToolsDeleteDraftAgentVersionController,
  ToolsExportAgentVersionController,
  ToolsImportAgentVersionController,
];

export const ToolsAgentVersionApiResolvers = [
  ToolsPaginateAgentVersionsResolver,
  ToolsGetAgentVersionsResolver,
  ToolsFindAgentVersionByIdResolver,
  ToolsFindAgentVersionResolver,
  ToolsCreateDraftAgentVersionResolver,
  ToolsUpdateDraftAgentVersionResolver,
  ToolsActivateAgentVersionResolver,
  ToolsDeleteDraftAgentVersionResolver,
  ToolsExportAgentVersionResolver,
  ToolsImportAgentVersionResolver,
];
