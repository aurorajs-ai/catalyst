/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineEntityRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-entity.repository.js';
export { automationRulesEngineEntityTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineEntityService } from './application/create/automation-create-rules-engine-entity.service.js';
import { AutomationFindRulesEngineEntityByIdService } from './application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationFindRulesEngineEntityService } from './application/find/automation-find-rules-engine-entity.service.js';
import { AutomationGetRulesEngineEntitiesService } from './application/get/automation-get-rules-engine-entities.service.js';
import { AutomationPaginateRulesEngineEntitiesService } from './application/paginate/automation-paginate-rules-engine-entities.service.js';
import { AutomationUpdateRulesEngineEntityByIdService } from './application/update/automation-update-rules-engine-entity-by-id.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineEntityHandler } from './application/create/automation-create-rules-engine-entity.handler.js';
import { AutomationFindRulesEngineEntityByIdHandler } from './application/find/automation-find-rules-engine-entity-by-id.handler.js';
import { AutomationFindRulesEngineEntityHandler } from './application/find/automation-find-rules-engine-entity.handler.js';
import { AutomationGetOptionsRulesEngineEntityHandler } from './application/get-options/automation-get-options-rules-engine-entity.handler.js';
import { AutomationGetRulesEngineEntitiesHandler } from './application/get/automation-get-rules-engine-entities.handler.js';
import { AutomationPaginateRulesEngineEntitiesHandler } from './application/paginate/automation-paginate-rules-engine-entities.handler.js';
import { AutomationUpdateRulesEngineEntityByIdHandler } from './application/update/automation-update-rules-engine-entity-by-id.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineEntityService,
  AutomationFindRulesEngineEntityByIdService,
  AutomationFindRulesEngineEntityService,
  AutomationGetRulesEngineEntitiesService,
  AutomationPaginateRulesEngineEntitiesService,
  AutomationUpdateRulesEngineEntityByIdService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineEntityHandler,
  AutomationFindRulesEngineEntityByIdHandler,
  AutomationFindRulesEngineEntityHandler,
  AutomationGetOptionsRulesEngineEntityHandler,
  AutomationGetRulesEngineEntitiesHandler,
  AutomationPaginateRulesEngineEntitiesHandler,
  AutomationUpdateRulesEngineEntityByIdHandler,
};

export const AutomationRulesEngineEntityHandlers = [
  AutomationCreateRulesEngineEntityHandler,
  AutomationPaginateRulesEngineEntitiesHandler,
  AutomationGetRulesEngineEntitiesHandler,
  AutomationFindRulesEngineEntityByIdHandler,
  AutomationFindRulesEngineEntityHandler,
  AutomationUpdateRulesEngineEntityByIdHandler,
  AutomationGetOptionsRulesEngineEntityHandler,
];

export const AutomationRulesEngineEntityServices = [
  AutomationCreateRulesEngineEntityService,
  AutomationPaginateRulesEngineEntitiesService,
  AutomationGetRulesEngineEntitiesService,
  AutomationFindRulesEngineEntityService,
  AutomationFindRulesEngineEntityByIdService,
  AutomationUpdateRulesEngineEntityByIdService,
];
