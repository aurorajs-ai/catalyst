/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  ToolsCreateAgentPayload,
  ToolsUpdateAgentByIdPayload,
  ToolsUpdateAgentsPayload,
} from './application/tools-agent.payload-types.js';
export { ToolsDrizzleAgentRepository } from './infrastructure/drizzle/tools-drizzle-agent.repository.js';
export { toolsAgentTable } from './infrastructure/drizzle/tools-drizzle-agent.schema.js';

// 3 - import services
import { ToolsFindAgentByIdService } from './application/find/tools-find-agent-by-id.service.js';
import { ToolsFindAgentService } from './application/find/tools-find-agent.service.js';
import { ToolsGetAgentsService } from './application/get/tools-get-agents.service.js';
import { ToolsPaginateAgentsService } from './application/paginate/tools-paginate-agents.service.js';
import { ToolsUpdateAgentByIdService } from './application/update/tools-update-agent-by-id.service.js';

// 4 - import handlers
import { ToolsFindAgentByIdHandler } from './application/find/tools-find-agent-by-id.handler.js';
import { ToolsFindAgentHandler } from './application/find/tools-find-agent.handler.js';
import { ToolsGetUsageAgentHandler } from './application/get-usage/tools-get-usage-agent.handler.js';
import { ToolsGetAgentsHandler } from './application/get/tools-get-agents.handler.js';
import { ToolsPaginateAgentsHandler } from './application/paginate/tools-paginate-agents.handler.js';
import { ToolsUpdateAgentByIdHandler } from './application/update/tools-update-agent-by-id.handler.js';

// 5 - export services
export {
  ToolsFindAgentByIdService,
  ToolsFindAgentService,
  ToolsGetAgentsService,
  ToolsPaginateAgentsService,
  ToolsUpdateAgentByIdService,
};

// 6 - export handlers
export {
  ToolsFindAgentByIdHandler,
  ToolsFindAgentHandler,
  ToolsGetAgentsHandler,
  ToolsGetUsageAgentHandler,
  ToolsPaginateAgentsHandler,
  ToolsUpdateAgentByIdHandler,
};

export const ToolsAgentHandlers = [
  ToolsPaginateAgentsHandler,
  ToolsGetAgentsHandler,
  ToolsFindAgentByIdHandler,
  ToolsFindAgentHandler,
  ToolsUpdateAgentByIdHandler,
  ToolsGetUsageAgentHandler,
];

export const ToolsAgentServices = [
  ToolsPaginateAgentsService,
  ToolsGetAgentsService,
  ToolsFindAgentService,
  ToolsFindAgentByIdService,
  ToolsUpdateAgentByIdService,
];
