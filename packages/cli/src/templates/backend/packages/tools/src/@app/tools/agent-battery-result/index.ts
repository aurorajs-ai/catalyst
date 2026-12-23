/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleAgentBatteryResultRepository } from './infrastructure/drizzle/tools-drizzle-agent-battery-result.repository.js';
export { toolsAgentBatteryResultTable } from './infrastructure/drizzle/tools-drizzle-agent-battery-result.schema.js';

// 3 - import services
import { ToolsFindAgentBatteryResultByIdService } from './application/find/tools-find-agent-battery-result-by-id.service.js';
import { ToolsFindAgentBatteryResultService } from './application/find/tools-find-agent-battery-result.service.js';
import { ToolsGetAgentBatteryResultsService } from './application/get/tools-get-agent-battery-results.service.js';
import { ToolsPaginateAgentBatteryResultsService } from './application/paginate/tools-paginate-agent-battery-results.service.js';

// 4 - import handlers
import { ToolsFindAgentBatteryResultByIdHandler } from './application/find/tools-find-agent-battery-result-by-id.handler.js';
import { ToolsFindAgentBatteryResultHandler } from './application/find/tools-find-agent-battery-result.handler.js';
import { ToolsGetComparisonAgentBatteryResultHandler } from './application/get-comparison/tools-get-comparison-agent-battery-result.handler.js';
import { ToolsGetAgentBatteryResultsHandler } from './application/get/tools-get-agent-battery-results.handler.js';
import { ToolsPaginateAgentBatteryResultsHandler } from './application/paginate/tools-paginate-agent-battery-results.handler.js';

// 5 - export services
export {
  ToolsFindAgentBatteryResultByIdService,
  ToolsFindAgentBatteryResultService,
  ToolsGetAgentBatteryResultsService,
  ToolsPaginateAgentBatteryResultsService,
};

// 6 - export handlers
export {
  ToolsFindAgentBatteryResultByIdHandler,
  ToolsFindAgentBatteryResultHandler,
  ToolsGetAgentBatteryResultsHandler,
  ToolsGetComparisonAgentBatteryResultHandler,
  ToolsPaginateAgentBatteryResultsHandler,
};

export const ToolsAgentBatteryResultHandlers = [
  ToolsGetComparisonAgentBatteryResultHandler,
  ToolsPaginateAgentBatteryResultsHandler,
  ToolsGetAgentBatteryResultsHandler,
  ToolsFindAgentBatteryResultByIdHandler,
  ToolsFindAgentBatteryResultHandler,
];

export const ToolsAgentBatteryResultServices = [
  ToolsPaginateAgentBatteryResultsService,
  ToolsGetAgentBatteryResultsService,
  ToolsFindAgentBatteryResultService,
  ToolsFindAgentBatteryResultByIdService,
];
