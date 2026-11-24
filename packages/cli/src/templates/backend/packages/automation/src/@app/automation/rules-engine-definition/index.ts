/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineDefinitionRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-definition.repository.js';
export { automationRulesEngineDefinitionTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-definition.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineDefinitionService } from './application/create/automation-create-rules-engine-definition.service.js';
import { AutomationDeleteRulesEngineDefinitionByIdService } from './application/delete/automation-delete-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from './application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionService } from './application/find/automation-find-rules-engine-definition.service.js';
import { AutomationGetRulesEngineDefinitionsService } from './application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationPaginateRulesEngineDefinitionsService } from './application/paginate/automation-paginate-rules-engine-definitions.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from './application/update/automation-update-rules-engine-definition-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineDefinitionHandler } from './application/create/automation-create-rules-engine-definition.handler.js';
import { AutomationDeleteRulesEngineDefinitionByIdHandler } from './application/delete/automation-delete-rules-engine-definition-by-id.handler.js';
import { AutomationFindRulesEngineDefinitionByIdHandler } from './application/find/automation-find-rules-engine-definition-by-id.handler.js';
import { AutomationFindRulesEngineDefinitionHandler } from './application/find/automation-find-rules-engine-definition.handler.js';
import { AutomationGetRulesEngineDefinitionsHandler } from './application/get/automation-get-rules-engine-definitions.handler.js';
import { AutomationPaginateRulesEngineDefinitionsHandler } from './application/paginate/automation-paginate-rules-engine-definitions.handler.js';
import { AutomationReorderRulesEngineDefinitionHandler } from './application/reorder/automation-reorder-rules-engine-definition.handler.js';
import { AutomationSaveRulesEngineDefinitionHandler } from './application/save/automation-save-rules-engine-definition.handler.js';
import { AutomationUpdateRulesEngineDefinitionByIdHandler } from './application/update/automation-update-rules-engine-definition-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineDefinitionService,
  AutomationDeleteRulesEngineDefinitionByIdService,
  AutomationFindRulesEngineDefinitionByIdService,
  AutomationFindRulesEngineDefinitionService,
  AutomationGetRulesEngineDefinitionsService,
  AutomationPaginateRulesEngineDefinitionsService,
  AutomationUpdateRulesEngineDefinitionByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineDefinitionHandler,
  AutomationDeleteRulesEngineDefinitionByIdHandler,
  AutomationFindRulesEngineDefinitionByIdHandler,
  AutomationFindRulesEngineDefinitionHandler,
  AutomationGetRulesEngineDefinitionsHandler,
  AutomationPaginateRulesEngineDefinitionsHandler,
  AutomationReorderRulesEngineDefinitionHandler,
  AutomationSaveRulesEngineDefinitionHandler,
  AutomationUpdateRulesEngineDefinitionByIdHandler,
};

export const AutomationRulesEngineDefinitionHandlers = [
  AutomationCreateRulesEngineDefinitionHandler,
  AutomationPaginateRulesEngineDefinitionsHandler,
  AutomationGetRulesEngineDefinitionsHandler,
  AutomationFindRulesEngineDefinitionByIdHandler,
  AutomationFindRulesEngineDefinitionHandler,
  AutomationUpdateRulesEngineDefinitionByIdHandler,
  AutomationDeleteRulesEngineDefinitionByIdHandler,
  AutomationSaveRulesEngineDefinitionHandler,
  AutomationReorderRulesEngineDefinitionHandler,
];

export const AutomationRulesEngineDefinitionServices = [
  AutomationCreateRulesEngineDefinitionService,
  AutomationPaginateRulesEngineDefinitionsService,
  AutomationGetRulesEngineDefinitionsService,
  AutomationFindRulesEngineDefinitionService,
  AutomationFindRulesEngineDefinitionByIdService,
  AutomationUpdateRulesEngineDefinitionByIdService,
  AutomationDeleteRulesEngineDefinitionByIdService,
];
