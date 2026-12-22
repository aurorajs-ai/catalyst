/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleAgentMajorRepository } from './infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
export { toolsAgentMajorTable } from './infrastructure/drizzle/tools-drizzle-agent-major.schema.js';

// 3 - import services
import { ToolsFindAgentMajorByIdService } from './application/find/tools-find-agent-major-by-id.service.js';
import { ToolsFindAgentMajorService } from './application/find/tools-find-agent-major.service.js';
import { ToolsGetAgentMajorsService } from './application/get/tools-get-agent-majors.service.js';
import { ToolsPaginateAgentMajorsService } from './application/paginate/tools-paginate-agent-majors.service.js';

// 4 - import handlers
import { ToolsCheckStateAgentMajorHandler } from './application/check-state/tools-check-state-agent-major.handler.js';
import { ToolsFindAgentMajorByIdHandler } from './application/find/tools-find-agent-major-by-id.handler.js';
import { ToolsFindAgentMajorHandler } from './application/find/tools-find-agent-major.handler.js';
import { ToolsGetAgentMajorsHandler } from './application/get/tools-get-agent-majors.handler.js';
import { ToolsPaginateAgentMajorsHandler } from './application/paginate/tools-paginate-agent-majors.handler.js';

// 5 - export services
export {
  ToolsFindAgentMajorByIdService,
  ToolsFindAgentMajorService,
  ToolsGetAgentMajorsService,
  ToolsPaginateAgentMajorsService,
};

// 6 - export handlers
export {
  ToolsCheckStateAgentMajorHandler,
  ToolsFindAgentMajorByIdHandler,
  ToolsFindAgentMajorHandler,
  ToolsGetAgentMajorsHandler,
  ToolsPaginateAgentMajorsHandler,
};

export const ToolsAgentMajorHandlers = [
  ToolsPaginateAgentMajorsHandler,
  ToolsGetAgentMajorsHandler,
  ToolsFindAgentMajorByIdHandler,
  ToolsFindAgentMajorHandler,
  ToolsCheckStateAgentMajorHandler,
];

export const ToolsAgentMajorServices = [
  ToolsPaginateAgentMajorsService,
  ToolsGetAgentMajorsService,
  ToolsFindAgentMajorService,
  ToolsFindAgentMajorByIdService,
];
