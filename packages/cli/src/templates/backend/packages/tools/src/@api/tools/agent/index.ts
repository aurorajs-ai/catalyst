/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
// 1 - export DTOs
export {
  ToolsAgentUsageFiguresDto,
  ToolsAgentVersionFiguresDto,
} from './dto/tools-agent-usage-figures.dto.js';
export { ToolsAgentDto } from './dto/tools-agent.dto.js';
export { ToolsUpdateAgentByIdDto } from './dto/tools-update-agent-by-id.dto.js';
export { ToolsUpdateAgentsDto } from './dto/tools-update-agents.dto.js';

// 2 - export controllers
export {
  ToolsFindAgentByIdController,
  ToolsFindAgentController,
  ToolsGetAgentsController,
  ToolsGetUsageAgentController,
  ToolsPaginateAgentsController,
  ToolsUpdateAgentByIdController,
};

// 3 - export resolvers
export {
  ToolsFindAgentByIdResolver,
  ToolsFindAgentResolver,
  ToolsGetAgentsResolver,
  ToolsGetUsageAgentResolver,
  ToolsPaginateAgentsResolver,
  ToolsUpdateAgentByIdResolver,
};

// 4 - import controllers
import { ToolsFindAgentByIdController } from './controllers/tools-find-agent-by-id.controller.js';
import { ToolsFindAgentController } from './controllers/tools-find-agent.controller.js';
import { ToolsGetAgentsController } from './controllers/tools-get-agents.controller.js';
import { ToolsGetUsageAgentController } from './controllers/tools-get-usage-agent.controller.js';
import { ToolsPaginateAgentsController } from './controllers/tools-paginate-agents.controller.js';
import { ToolsUpdateAgentByIdController } from './controllers/tools-update-agent-by-id.controller.js';

// 5 - import resolvers
import { ToolsFindAgentByIdResolver } from './resolvers/tools-find-agent-by-id.resolver.js';
import { ToolsFindAgentResolver } from './resolvers/tools-find-agent.resolver.js';
import { ToolsGetAgentsResolver } from './resolvers/tools-get-agents.resolver.js';
import { ToolsGetUsageAgentResolver } from './resolvers/tools-get-usage-agent.resolver.js';
import { ToolsPaginateAgentsResolver } from './resolvers/tools-paginate-agents.resolver.js';
import { ToolsUpdateAgentByIdResolver } from './resolvers/tools-update-agent-by-id.resolver.js';

export const ToolsAgentApiControllers = [
  ToolsPaginateAgentsController,
  ToolsGetAgentsController,
  ToolsFindAgentByIdController,
  ToolsFindAgentController,
  ToolsUpdateAgentByIdController,
  ToolsGetUsageAgentController,
];

export const ToolsAgentApiResolvers = [
  ToolsPaginateAgentsResolver,
  ToolsGetAgentsResolver,
  ToolsFindAgentByIdResolver,
  ToolsFindAgentResolver,
  ToolsUpdateAgentByIdResolver,
  ToolsGetUsageAgentResolver,
];
