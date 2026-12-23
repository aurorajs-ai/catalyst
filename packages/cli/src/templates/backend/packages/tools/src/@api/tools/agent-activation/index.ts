/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentActivationDto } from './dto/tools-agent-activation.dto.js';
export { ToolsUpdateAgentActivationByIdDto } from './dto/tools-update-agent-activation-by-id.dto.js';
export { ToolsUpdateAgentActivationsDto } from './dto/tools-update-agent-activations.dto.js';

// 2 - export controllers
export {
  ToolsFindAgentActivationByIdController,
  ToolsFindAgentActivationController,
  ToolsGetAgentActivationsController,
  ToolsPaginateAgentActivationsController,
};

// 3 - export resolvers
export {
  ToolsFindAgentActivationByIdResolver,
  ToolsFindAgentActivationResolver,
  ToolsGetAgentActivationsResolver,
  ToolsPaginateAgentActivationsResolver,
};

// 4 - import controllers
import { ToolsFindAgentActivationByIdController } from './controllers/tools-find-agent-activation-by-id.controller.js';
import { ToolsFindAgentActivationController } from './controllers/tools-find-agent-activation.controller.js';
import { ToolsGetAgentActivationsController } from './controllers/tools-get-agent-activations.controller.js';
import { ToolsPaginateAgentActivationsController } from './controllers/tools-paginate-agent-activations.controller.js';

// 5 - import resolvers
import { ToolsFindAgentActivationByIdResolver } from './resolvers/tools-find-agent-activation-by-id.resolver.js';
import { ToolsFindAgentActivationResolver } from './resolvers/tools-find-agent-activation.resolver.js';
import { ToolsGetAgentActivationsResolver } from './resolvers/tools-get-agent-activations.resolver.js';
import { ToolsPaginateAgentActivationsResolver } from './resolvers/tools-paginate-agent-activations.resolver.js';

export const ToolsAgentActivationApiControllers = [
  ToolsPaginateAgentActivationsController,
  ToolsGetAgentActivationsController,
  ToolsFindAgentActivationByIdController,
  ToolsFindAgentActivationController,
];

export const ToolsAgentActivationApiResolvers = [
  ToolsPaginateAgentActivationsResolver,
  ToolsGetAgentActivationsResolver,
  ToolsFindAgentActivationByIdResolver,
  ToolsFindAgentActivationResolver,
];
