/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentMajorDto } from './dto/tools-agent-major.dto.js';
export { ToolsUpdateAgentMajorByIdDto } from './dto/tools-update-agent-major-by-id.dto.js';
export { ToolsUpdateAgentMajorsDto } from './dto/tools-update-agent-majors.dto.js';

// 2 - export controllers
export {
  ToolsCheckStateAgentMajorController,
  ToolsFindAgentMajorByIdController,
  ToolsFindAgentMajorController,
  ToolsGetAgentMajorsController,
  ToolsPaginateAgentMajorsController,
};

// 3 - export resolvers
export {
  ToolsCheckStateAgentMajorResolver,
  ToolsFindAgentMajorByIdResolver,
  ToolsFindAgentMajorResolver,
  ToolsGetAgentMajorsResolver,
  ToolsPaginateAgentMajorsResolver,
};

// 4 - import controllers
import { ToolsCheckStateAgentMajorController } from './controllers/tools-check-state-agent-major.controller.js';
import { ToolsFindAgentMajorByIdController } from './controllers/tools-find-agent-major-by-id.controller.js';
import { ToolsFindAgentMajorController } from './controllers/tools-find-agent-major.controller.js';
import { ToolsGetAgentMajorsController } from './controllers/tools-get-agent-majors.controller.js';
import { ToolsPaginateAgentMajorsController } from './controllers/tools-paginate-agent-majors.controller.js';

// 5 - import resolvers
import { ToolsCheckStateAgentMajorResolver } from './resolvers/tools-check-state-agent-major.resolver.js';
import { ToolsFindAgentMajorByIdResolver } from './resolvers/tools-find-agent-major-by-id.resolver.js';
import { ToolsFindAgentMajorResolver } from './resolvers/tools-find-agent-major.resolver.js';
import { ToolsGetAgentMajorsResolver } from './resolvers/tools-get-agent-majors.resolver.js';
import { ToolsPaginateAgentMajorsResolver } from './resolvers/tools-paginate-agent-majors.resolver.js';

export const ToolsAgentMajorApiControllers = [
  ToolsPaginateAgentMajorsController,
  ToolsGetAgentMajorsController,
  ToolsFindAgentMajorByIdController,
  ToolsFindAgentMajorController,
  ToolsCheckStateAgentMajorController,
];

export const ToolsAgentMajorApiResolvers = [
  ToolsPaginateAgentMajorsResolver,
  ToolsGetAgentMajorsResolver,
  ToolsFindAgentMajorByIdResolver,
  ToolsFindAgentMajorResolver,
  ToolsCheckStateAgentMajorResolver,
];
