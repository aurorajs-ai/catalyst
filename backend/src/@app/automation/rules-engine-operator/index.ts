/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  AutomationCreateRulesEngineOperatorPayload,
  AutomationUpdateRulesEngineOperatorByIdPayload,
  AutomationUpdateRulesEngineOperatorsPayload,
} from './application/automation-rules-engine-operator.payload-types.js';
export { AutomationDrizzleRulesEngineOperatorRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-operator.repository.js';
export { automationRulesEngineOperatorTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-operator.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineOperatorService } from './application/create/automation-create-rules-engine-operator.service.js';
import { AutomationFindRulesEngineOperatorByIdService } from './application/find/automation-find-rules-engine-operator-by-id.service.js';
import { AutomationFindRulesEngineOperatorService } from './application/find/automation-find-rules-engine-operator.service.js';
import { AutomationGetRulesEngineOperatorsService } from './application/get/automation-get-rules-engine-operators.service.js';
import { AutomationPaginateRulesEngineOperatorsService } from './application/paginate/automation-paginate-rules-engine-operators.service.js';
import { AutomationUpdateRulesEngineOperatorByIdService } from './application/update/automation-update-rules-engine-operator-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineOperatorHandler } from './application/create/automation-create-rules-engine-operator.handler.js';
import { AutomationFindRulesEngineOperatorByIdHandler } from './application/find/automation-find-rules-engine-operator-by-id.handler.js';
import { AutomationFindRulesEngineOperatorHandler } from './application/find/automation-find-rules-engine-operator.handler.js';
import { AutomationGetRulesEngineOperatorsHandler } from './application/get/automation-get-rules-engine-operators.handler.js';
import { AutomationPaginateRulesEngineOperatorsHandler } from './application/paginate/automation-paginate-rules-engine-operators.handler.js';
import { AutomationUpdateRulesEngineOperatorByIdHandler } from './application/update/automation-update-rules-engine-operator-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorByIdService,
  AutomationFindRulesEngineOperatorService,
  AutomationGetRulesEngineOperatorsService,
  AutomationPaginateRulesEngineOperatorsService,
  AutomationUpdateRulesEngineOperatorByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineOperatorHandler,
  AutomationFindRulesEngineOperatorByIdHandler,
  AutomationFindRulesEngineOperatorHandler,
  AutomationGetRulesEngineOperatorsHandler,
  AutomationPaginateRulesEngineOperatorsHandler,
  AutomationUpdateRulesEngineOperatorByIdHandler,
};

export const AutomationRulesEngineOperatorHandlers = [
  AutomationCreateRulesEngineOperatorHandler,
  AutomationPaginateRulesEngineOperatorsHandler,
  AutomationGetRulesEngineOperatorsHandler,
  AutomationFindRulesEngineOperatorByIdHandler,
  AutomationFindRulesEngineOperatorHandler,
  AutomationUpdateRulesEngineOperatorByIdHandler,
];

export const AutomationRulesEngineOperatorServices = [
  AutomationCreateRulesEngineOperatorService,
  AutomationPaginateRulesEngineOperatorsService,
  AutomationGetRulesEngineOperatorsService,
  AutomationFindRulesEngineOperatorService,
  AutomationFindRulesEngineOperatorByIdService,
  AutomationUpdateRulesEngineOperatorByIdService,
];
