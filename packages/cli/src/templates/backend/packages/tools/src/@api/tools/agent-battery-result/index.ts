/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentBatteryComparisonDto } from './dto/tools-agent-battery-comparison.dto.js';
export { ToolsAgentBatteryResultDto } from './dto/tools-agent-battery-result.dto.js';
export { ToolsUpdateAgentBatteryResultByIdDto } from './dto/tools-update-agent-battery-result-by-id.dto.js';
export { ToolsUpdateAgentBatteryResultsDto } from './dto/tools-update-agent-battery-results.dto.js';

// 2 - export controllers
export {
  ToolsFindAgentBatteryResultByIdController,
  ToolsFindAgentBatteryResultController,
  ToolsGetAgentBatteryResultsController,
  ToolsGetComparisonAgentBatteryResultController,
  ToolsPaginateAgentBatteryResultsController,
};

// 3 - export resolvers
export {
  ToolsFindAgentBatteryResultByIdResolver,
  ToolsFindAgentBatteryResultResolver,
  ToolsGetAgentBatteryResultsResolver,
  ToolsGetComparisonAgentBatteryResultResolver,
  ToolsPaginateAgentBatteryResultsResolver,
};

// 4 - import controllers
import { ToolsFindAgentBatteryResultByIdController } from './controllers/tools-find-agent-battery-result-by-id.controller.js';
import { ToolsFindAgentBatteryResultController } from './controllers/tools-find-agent-battery-result.controller.js';
import { ToolsGetAgentBatteryResultsController } from './controllers/tools-get-agent-battery-results.controller.js';
import { ToolsGetComparisonAgentBatteryResultController } from './controllers/tools-get-comparison-agent-battery-result.controller.js';
import { ToolsPaginateAgentBatteryResultsController } from './controllers/tools-paginate-agent-battery-results.controller.js';

// 5 - import resolvers
import { ToolsFindAgentBatteryResultByIdResolver } from './resolvers/tools-find-agent-battery-result-by-id.resolver.js';
import { ToolsFindAgentBatteryResultResolver } from './resolvers/tools-find-agent-battery-result.resolver.js';
import { ToolsGetAgentBatteryResultsResolver } from './resolvers/tools-get-agent-battery-results.resolver.js';
import { ToolsGetComparisonAgentBatteryResultResolver } from './resolvers/tools-get-comparison-agent-battery-result.resolver.js';
import { ToolsPaginateAgentBatteryResultsResolver } from './resolvers/tools-paginate-agent-battery-results.resolver.js';

export const ToolsAgentBatteryResultApiControllers = [
  ToolsGetComparisonAgentBatteryResultController,
  ToolsPaginateAgentBatteryResultsController,
  ToolsGetAgentBatteryResultsController,
  ToolsFindAgentBatteryResultByIdController,
  ToolsFindAgentBatteryResultController,
];

export const ToolsAgentBatteryResultApiResolvers = [
  ToolsGetComparisonAgentBatteryResultResolver,
  ToolsPaginateAgentBatteryResultsResolver,
  ToolsGetAgentBatteryResultsResolver,
  ToolsFindAgentBatteryResultByIdResolver,
  ToolsFindAgentBatteryResultResolver,
];
