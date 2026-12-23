/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
// 1 - export DTOs
export { ToolsAgentCorrectionDto } from './dto/tools-agent-correction.dto.js';
export { ToolsReviewAgentCorrectionDto } from './dto/tools-review-agent-correction.dto.js';
export { ToolsUpdateAgentCorrectionByIdDto } from './dto/tools-update-agent-correction-by-id.dto.js';
export { ToolsUpdateAgentCorrectionsDto } from './dto/tools-update-agent-corrections.dto.js';

// 2 - export controllers
export {
  ToolsFindAgentCorrectionByIdController,
  ToolsFindAgentCorrectionController,
  ToolsGetAgentCorrectionsController,
  ToolsPaginateAgentCorrectionsController,
  ToolsReviewAgentCorrectionController,
};

// 3 - export resolvers
export {
  ToolsFindAgentCorrectionByIdResolver,
  ToolsFindAgentCorrectionResolver,
  ToolsGetAgentCorrectionsResolver,
  ToolsPaginateAgentCorrectionsResolver,
  ToolsReviewAgentCorrectionResolver,
};

// 4 - import controllers
import { ToolsFindAgentCorrectionByIdController } from './controllers/tools-find-agent-correction-by-id.controller.js';
import { ToolsFindAgentCorrectionController } from './controllers/tools-find-agent-correction.controller.js';
import { ToolsGetAgentCorrectionsController } from './controllers/tools-get-agent-corrections.controller.js';
import { ToolsPaginateAgentCorrectionsController } from './controllers/tools-paginate-agent-corrections.controller.js';
import { ToolsReviewAgentCorrectionController } from './controllers/tools-review-agent-correction.controller.js';

// 5 - import resolvers
import { ToolsFindAgentCorrectionByIdResolver } from './resolvers/tools-find-agent-correction-by-id.resolver.js';
import { ToolsFindAgentCorrectionResolver } from './resolvers/tools-find-agent-correction.resolver.js';
import { ToolsGetAgentCorrectionsResolver } from './resolvers/tools-get-agent-corrections.resolver.js';
import { ToolsPaginateAgentCorrectionsResolver } from './resolvers/tools-paginate-agent-corrections.resolver.js';
import { ToolsReviewAgentCorrectionResolver } from './resolvers/tools-review-agent-correction.resolver.js';

export const ToolsAgentCorrectionApiControllers = [
  ToolsPaginateAgentCorrectionsController,
  ToolsGetAgentCorrectionsController,
  ToolsFindAgentCorrectionByIdController,
  ToolsFindAgentCorrectionController,
  ToolsReviewAgentCorrectionController,
];

export const ToolsAgentCorrectionApiResolvers = [
  ToolsPaginateAgentCorrectionsResolver,
  ToolsGetAgentCorrectionsResolver,
  ToolsFindAgentCorrectionByIdResolver,
  ToolsFindAgentCorrectionResolver,
  ToolsReviewAgentCorrectionResolver,
];
