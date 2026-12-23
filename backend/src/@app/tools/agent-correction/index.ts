/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleAgentCorrectionRepository } from './infrastructure/drizzle/tools-drizzle-agent-correction.repository.js';
export { toolsAgentCorrectionTable } from './infrastructure/drizzle/tools-drizzle-agent-correction.schema.js';

// 3 - import services
import { ToolsFindAgentCorrectionByIdService } from './application/find/tools-find-agent-correction-by-id.service.js';
import { ToolsFindAgentCorrectionService } from './application/find/tools-find-agent-correction.service.js';
import { ToolsGetAgentCorrectionsService } from './application/get/tools-get-agent-corrections.service.js';
import { ToolsPaginateAgentCorrectionsService } from './application/paginate/tools-paginate-agent-corrections.service.js';

// 4 - import handlers
import { ToolsFindAgentCorrectionByIdHandler } from './application/find/tools-find-agent-correction-by-id.handler.js';
import { ToolsFindAgentCorrectionHandler } from './application/find/tools-find-agent-correction.handler.js';
import { ToolsGetAgentCorrectionsHandler } from './application/get/tools-get-agent-corrections.handler.js';
import { ToolsPaginateAgentCorrectionsHandler } from './application/paginate/tools-paginate-agent-corrections.handler.js';
import { ToolsReviewAgentCorrectionHandler } from './application/review/tools-review-agent-correction.handler.js';

// 5 - export services
export {
  ToolsFindAgentCorrectionByIdService,
  ToolsFindAgentCorrectionService,
  ToolsGetAgentCorrectionsService,
  ToolsPaginateAgentCorrectionsService,
};

// 6 - export handlers
export {
  ToolsFindAgentCorrectionByIdHandler,
  ToolsFindAgentCorrectionHandler,
  ToolsGetAgentCorrectionsHandler,
  ToolsPaginateAgentCorrectionsHandler,
  ToolsReviewAgentCorrectionHandler,
};

export const ToolsAgentCorrectionHandlers = [
  ToolsPaginateAgentCorrectionsHandler,
  ToolsGetAgentCorrectionsHandler,
  ToolsFindAgentCorrectionByIdHandler,
  ToolsFindAgentCorrectionHandler,
  ToolsReviewAgentCorrectionHandler,
];

export const ToolsAgentCorrectionServices = [
  ToolsPaginateAgentCorrectionsService,
  ToolsGetAgentCorrectionsService,
  ToolsFindAgentCorrectionService,
  ToolsFindAgentCorrectionByIdService,
];
