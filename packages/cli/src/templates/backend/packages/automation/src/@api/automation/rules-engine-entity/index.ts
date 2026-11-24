/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
// 1 - export DTOs
export { AutomationGetOptionsRulesEngineEntityDto } from './dto/automation-get-options-rules-engine-entity.dto.js';
export { AutomationRulesEngineEntityDto } from './dto/automation-rules-engine-entity.dto.js';
export { AutomationRulesEngineOptionDto } from './dto/automation-rules-engine-option.dto.js';
export { AutomationUpdateRulesEngineEntitiesDto } from './dto/automation-update-rules-engine-entities.dto.js';
export { AutomationUpdateRulesEngineEntityByIdDto } from './dto/automation-update-rules-engine-entity-by-id.dto.js';

// 2 - export controllers
export {
  AutomationFindRulesEngineEntityByIdController,
  AutomationFindRulesEngineEntityController,
  AutomationGetOptionsRulesEngineEntityController,
  AutomationGetRulesEngineEntitiesController,
  AutomationPaginateRulesEngineEntitiesController,
  AutomationUpdateRulesEngineEntityByIdController,
};

// 3 - export resolvers
export {
  AutomationFindRulesEngineEntityByIdResolver,
  AutomationFindRulesEngineEntityResolver,
  AutomationGetOptionsRulesEngineEntityResolver,
  AutomationGetRulesEngineEntitiesResolver,
  AutomationPaginateRulesEngineEntitiesResolver,
  AutomationUpdateRulesEngineEntityByIdResolver,
};

// 4 - import controllers
import { AutomationFindRulesEngineEntityByIdController } from './controllers/automation-find-rules-engine-entity-by-id.controller.js';
import { AutomationFindRulesEngineEntityController } from './controllers/automation-find-rules-engine-entity.controller.js';
import { AutomationGetOptionsRulesEngineEntityController } from './controllers/automation-get-options-rules-engine-entity.controller.js';
import { AutomationGetRulesEngineEntitiesController } from './controllers/automation-get-rules-engine-entities.controller.js';
import { AutomationPaginateRulesEngineEntitiesController } from './controllers/automation-paginate-rules-engine-entities.controller.js';
import { AutomationUpdateRulesEngineEntityByIdController } from './controllers/automation-update-rules-engine-entity-by-id.controller.js';

// 5 - import resolvers
import { AutomationFindRulesEngineEntityByIdResolver } from './resolvers/automation-find-rules-engine-entity-by-id.resolver.js';
import { AutomationFindRulesEngineEntityResolver } from './resolvers/automation-find-rules-engine-entity.resolver.js';
import { AutomationGetOptionsRulesEngineEntityResolver } from './resolvers/automation-get-options-rules-engine-entity.resolver.js';
import { AutomationGetRulesEngineEntitiesResolver } from './resolvers/automation-get-rules-engine-entities.resolver.js';
import { AutomationPaginateRulesEngineEntitiesResolver } from './resolvers/automation-paginate-rules-engine-entities.resolver.js';
import { AutomationUpdateRulesEngineEntityByIdResolver } from './resolvers/automation-update-rules-engine-entity-by-id.resolver.js';

export const AutomationRulesEngineEntityApiControllers = [
  AutomationPaginateRulesEngineEntitiesController,
  AutomationGetRulesEngineEntitiesController,
  AutomationFindRulesEngineEntityByIdController,
  AutomationFindRulesEngineEntityController,
  AutomationUpdateRulesEngineEntityByIdController,
  AutomationGetOptionsRulesEngineEntityController,
];

export const AutomationRulesEngineEntityApiResolvers = [
  AutomationPaginateRulesEngineEntitiesResolver,
  AutomationGetRulesEngineEntitiesResolver,
  AutomationFindRulesEngineEntityByIdResolver,
  AutomationFindRulesEngineEntityResolver,
  AutomationUpdateRulesEngineEntityByIdResolver,
  AutomationGetOptionsRulesEngineEntityResolver,
];
