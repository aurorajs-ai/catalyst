/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  AutomationCreateRulesEngineFieldPayload,
  AutomationUpdateRulesEngineFieldByIdPayload,
  AutomationUpdateRulesEngineFieldsPayload,
} from './application/automation-rules-engine-field.payload-types.js';
export { AutomationDrizzleRulesEngineFieldRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-field.repository.js';
export { automationRulesEngineFieldTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-field.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineFieldService } from './application/create/automation-create-rules-engine-field.service.js';
import { AutomationFindRulesEngineFieldByIdService } from './application/find/automation-find-rules-engine-field-by-id.service.js';
import { AutomationFindRulesEngineFieldService } from './application/find/automation-find-rules-engine-field.service.js';
import { AutomationGetRulesEngineFieldsService } from './application/get/automation-get-rules-engine-fields.service.js';
import { AutomationPaginateRulesEngineFieldsService } from './application/paginate/automation-paginate-rules-engine-fields.service.js';
import { AutomationUpdateRulesEngineFieldByIdService } from './application/update/automation-update-rules-engine-field-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineFieldHandler } from './application/create/automation-create-rules-engine-field.handler.js';
import { AutomationFindRulesEngineFieldByIdHandler } from './application/find/automation-find-rules-engine-field-by-id.handler.js';
import { AutomationFindRulesEngineFieldHandler } from './application/find/automation-find-rules-engine-field.handler.js';
import { AutomationGetRulesEngineFieldsHandler } from './application/get/automation-get-rules-engine-fields.handler.js';
import { AutomationPaginateRulesEngineFieldsHandler } from './application/paginate/automation-paginate-rules-engine-fields.handler.js';
import { AutomationUpdateRulesEngineFieldByIdHandler } from './application/update/automation-update-rules-engine-field-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineFieldService,
  AutomationFindRulesEngineFieldByIdService,
  AutomationFindRulesEngineFieldService,
  AutomationGetRulesEngineFieldsService,
  AutomationPaginateRulesEngineFieldsService,
  AutomationUpdateRulesEngineFieldByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineFieldHandler,
  AutomationFindRulesEngineFieldByIdHandler,
  AutomationFindRulesEngineFieldHandler,
  AutomationGetRulesEngineFieldsHandler,
  AutomationPaginateRulesEngineFieldsHandler,
  AutomationUpdateRulesEngineFieldByIdHandler,
};

export const AutomationRulesEngineFieldHandlers = [
  AutomationCreateRulesEngineFieldHandler,
  AutomationPaginateRulesEngineFieldsHandler,
  AutomationGetRulesEngineFieldsHandler,
  AutomationFindRulesEngineFieldByIdHandler,
  AutomationFindRulesEngineFieldHandler,
  AutomationUpdateRulesEngineFieldByIdHandler,
];

export const AutomationRulesEngineFieldServices = [
  AutomationCreateRulesEngineFieldService,
  AutomationPaginateRulesEngineFieldsService,
  AutomationGetRulesEngineFieldsService,
  AutomationFindRulesEngineFieldService,
  AutomationFindRulesEngineFieldByIdService,
  AutomationUpdateRulesEngineFieldByIdService,
];
