/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export {
  ASSISTANT_QUOTA_VERDICT,
  ToolsAssistantQuotaService,
  type AssistantQuotaVerdict,
} from './application/quota/tools-assistant-quota.service.js';
export { ToolsDrizzleAssistantUsageRepository } from './infrastructure/drizzle/tools-drizzle-assistant-usage.repository.js';
export { toolsAssistantUsageTable } from './infrastructure/drizzle/tools-drizzle-assistant-usage.schema.js';

// 3 - import services
import { ToolsCountAssistantUsageService } from './application/count/tools-count-assistant-usage.service.js';
import { ToolsFindAssistantUsageByIdService } from './application/find/tools-find-assistant-usage-by-id.service.js';
import { ToolsFindAssistantUsageService } from './application/find/tools-find-assistant-usage.service.js';
import { ToolsGetAssistantUsagesService } from './application/get/tools-get-assistant-usages.service.js';
import { ToolsMaxAssistantUsageService } from './application/max/tools-max-assistant-usage.service.js';
import { ToolsMinAssistantUsageService } from './application/min/tools-min-assistant-usage.service.js';
import { ToolsPaginateAssistantUsagesService } from './application/paginate/tools-paginate-assistant-usages.service.js';
import { ToolsSumAssistantUsageService } from './application/sum/tools-sum-assistant-usage.service.js';

// #region AI customizations — ask handler types for the voice turn
export type {
  ToolsAskAssistantPayload,
  ToolsAskAssistantPrepared,
  ToolsAskAssistantPrincipal,
  ToolsAskAssistantResult,
} from './application/ask-assistant/tools-ask-assistant-assistant-usage.handler.js';
export {
  toolsAssistantErrorCode,
  type ToolsAssistantErrorCode,
} from './application/ask-assistant/tools-assistant-errors.function.js';
// #endregion

// #region AI customizations — assistant quota
import { ToolsAssistantQuotaService } from './application/quota/tools-assistant-quota.service.js';
// #endregion

// 4 - import handlers
import { ToolsAskAssistantAssistantUsageHandler } from './application/ask-assistant/tools-ask-assistant-assistant-usage.handler.js';
import { ToolsCountAssistantUsageHandler } from './application/count/tools-count-assistant-usage.handler.js';
import { ToolsFindAssistantUsageByIdHandler } from './application/find/tools-find-assistant-usage-by-id.handler.js';
import { ToolsFindAssistantUsageHandler } from './application/find/tools-find-assistant-usage.handler.js';
import { ToolsGetAssistantStatusAssistantUsageHandler } from './application/get-assistant-status/tools-get-assistant-status-assistant-usage.handler.js';
import { ToolsGetAssistantUsagesHandler } from './application/get/tools-get-assistant-usages.handler.js';
import { ToolsMaxAssistantUsageHandler } from './application/max/tools-max-assistant-usage.handler.js';
import { ToolsMinAssistantUsageHandler } from './application/min/tools-min-assistant-usage.handler.js';
import { ToolsPaginateAssistantUsagesHandler } from './application/paginate/tools-paginate-assistant-usages.handler.js';
import { ToolsSumAssistantUsageHandler } from './application/sum/tools-sum-assistant-usage.handler.js';

// 5 - export services
export {
  ToolsCountAssistantUsageService,
  ToolsFindAssistantUsageByIdService,
  ToolsFindAssistantUsageService,
  ToolsGetAssistantUsagesService,
  ToolsMaxAssistantUsageService,
  ToolsMinAssistantUsageService,
  ToolsPaginateAssistantUsagesService,
  ToolsSumAssistantUsageService,
};

// 6 - export handlers
export {
  ToolsAskAssistantAssistantUsageHandler,
  ToolsCountAssistantUsageHandler,
  ToolsFindAssistantUsageByIdHandler,
  ToolsFindAssistantUsageHandler,
  ToolsGetAssistantStatusAssistantUsageHandler,
  ToolsGetAssistantUsagesHandler,
  ToolsMaxAssistantUsageHandler,
  ToolsMinAssistantUsageHandler,
  ToolsPaginateAssistantUsagesHandler,
  ToolsSumAssistantUsageHandler,
};

export const ToolsAssistantUsageHandlers = [
  ToolsPaginateAssistantUsagesHandler,
  ToolsGetAssistantUsagesHandler,
  ToolsFindAssistantUsageByIdHandler,
  ToolsFindAssistantUsageHandler,
  ToolsCountAssistantUsageHandler,
  ToolsMaxAssistantUsageHandler,
  ToolsMinAssistantUsageHandler,
  ToolsSumAssistantUsageHandler,
  ToolsAskAssistantAssistantUsageHandler,
  ToolsGetAssistantStatusAssistantUsageHandler,
];

export const ToolsAssistantUsageServices = [
  ToolsPaginateAssistantUsagesService,
  ToolsGetAssistantUsagesService,
  ToolsFindAssistantUsageService,
  ToolsFindAssistantUsageByIdService,
  ToolsCountAssistantUsageService,
  ToolsMaxAssistantUsageService,
  ToolsMinAssistantUsageService,
  ToolsSumAssistantUsageService,
  // #region AI customizations — assistant quota
  ToolsAssistantQuotaService,
  // #endregion
];
