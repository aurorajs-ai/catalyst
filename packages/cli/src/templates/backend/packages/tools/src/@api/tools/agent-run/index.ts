/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentRunDto } from './dto/tools-agent-run.dto.js';
export { ToolsUpdateAgentRunByIdDto } from './dto/tools-update-agent-run-by-id.dto.js';
export { ToolsUpdateAgentRunsDto } from './dto/tools-update-agent-runs.dto.js';

// 2 - export controllers
export {
  ToolsFindAgentRunByIdController,
  ToolsFindAgentRunController,
  ToolsGetAgentRunsController,
  ToolsPaginateAgentRunsController,
};

// 3 - export resolvers
export {
  ToolsFindAgentRunByIdResolver,
  ToolsFindAgentRunResolver,
  ToolsGetAgentRunsResolver,
  ToolsPaginateAgentRunsResolver,
};

// 4 - import controllers
import { ToolsFindAgentRunByIdController } from './controllers/tools-find-agent-run-by-id.controller.js';
import { ToolsFindAgentRunController } from './controllers/tools-find-agent-run.controller.js';
import { ToolsGetAgentRunsController } from './controllers/tools-get-agent-runs.controller.js';
import { ToolsPaginateAgentRunsController } from './controllers/tools-paginate-agent-runs.controller.js';

// 5 - import resolvers
import { ToolsFindAgentRunByIdResolver } from './resolvers/tools-find-agent-run-by-id.resolver.js';
import { ToolsFindAgentRunResolver } from './resolvers/tools-find-agent-run.resolver.js';
import { ToolsGetAgentRunsResolver } from './resolvers/tools-get-agent-runs.resolver.js';
import { ToolsPaginateAgentRunsResolver } from './resolvers/tools-paginate-agent-runs.resolver.js';

export const ToolsAgentRunApiControllers = [
  ToolsPaginateAgentRunsController,
  ToolsGetAgentRunsController,
  ToolsFindAgentRunByIdController,
  ToolsFindAgentRunController,
];

export const ToolsAgentRunApiResolvers = [
  ToolsPaginateAgentRunsResolver,
  ToolsGetAgentRunsResolver,
  ToolsFindAgentRunByIdResolver,
  ToolsFindAgentRunResolver,
];
