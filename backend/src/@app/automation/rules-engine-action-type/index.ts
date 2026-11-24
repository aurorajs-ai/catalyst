/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  AutomationCreateRulesEngineActionTypePayload,
  AutomationUpdateRulesEngineActionTypeByIdPayload,
  AutomationUpdateRulesEngineActionTypesPayload,
} from './application/automation-rules-engine-action-type.payload-types.js';
export { AutomationDrizzleRulesEngineActionTypeRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-action-type.repository.js';
export { automationRulesEngineActionTypeTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-action-type.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineActionTypeService } from './application/create/automation-create-rules-engine-action-type.service.js';
import { AutomationFindRulesEngineActionTypeByIdService } from './application/find/automation-find-rules-engine-action-type-by-id.service.js';
import { AutomationFindRulesEngineActionTypeService } from './application/find/automation-find-rules-engine-action-type.service.js';
import { AutomationGetRulesEngineActionTypesService } from './application/get/automation-get-rules-engine-action-types.service.js';
import { AutomationPaginateRulesEngineActionTypesService } from './application/paginate/automation-paginate-rules-engine-action-types.service.js';
import { AutomationUpdateRulesEngineActionTypeByIdService } from './application/update/automation-update-rules-engine-action-type-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineActionTypeHandler } from './application/create/automation-create-rules-engine-action-type.handler.js';
import { AutomationFindRulesEngineActionTypeByIdHandler } from './application/find/automation-find-rules-engine-action-type-by-id.handler.js';
import { AutomationFindRulesEngineActionTypeHandler } from './application/find/automation-find-rules-engine-action-type.handler.js';
import { AutomationGetRulesEngineActionTypesHandler } from './application/get/automation-get-rules-engine-action-types.handler.js';
import { AutomationPaginateRulesEngineActionTypesHandler } from './application/paginate/automation-paginate-rules-engine-action-types.handler.js';
import { AutomationUpdateRulesEngineActionTypeByIdHandler } from './application/update/automation-update-rules-engine-action-type-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineActionTypeService,
  AutomationFindRulesEngineActionTypeByIdService,
  AutomationFindRulesEngineActionTypeService,
  AutomationGetRulesEngineActionTypesService,
  AutomationPaginateRulesEngineActionTypesService,
  AutomationUpdateRulesEngineActionTypeByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineActionTypeHandler,
  AutomationFindRulesEngineActionTypeByIdHandler,
  AutomationFindRulesEngineActionTypeHandler,
  AutomationGetRulesEngineActionTypesHandler,
  AutomationPaginateRulesEngineActionTypesHandler,
  AutomationUpdateRulesEngineActionTypeByIdHandler,
};

export const AutomationRulesEngineActionTypeHandlers = [
  AutomationCreateRulesEngineActionTypeHandler,
  AutomationPaginateRulesEngineActionTypesHandler,
  AutomationGetRulesEngineActionTypesHandler,
  AutomationFindRulesEngineActionTypeByIdHandler,
  AutomationFindRulesEngineActionTypeHandler,
  AutomationUpdateRulesEngineActionTypeByIdHandler,
];

export const AutomationRulesEngineActionTypeServices = [
  AutomationCreateRulesEngineActionTypeService,
  AutomationPaginateRulesEngineActionTypesService,
  AutomationGetRulesEngineActionTypesService,
  AutomationFindRulesEngineActionTypeService,
  AutomationFindRulesEngineActionTypeByIdService,
  AutomationUpdateRulesEngineActionTypeByIdService,
];
