/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
// 1 - export DTOs
export { AutomationRulesEngineOperatorDto } from './dto/automation-rules-engine-operator.dto.js';
export { AutomationUpdateRulesEngineOperatorByIdDto } from './dto/automation-update-rules-engine-operator-by-id.dto.js';
export { AutomationUpdateRulesEngineOperatorsDto } from './dto/automation-update-rules-engine-operators.dto.js';

// 2 - export controllers
export {
  AutomationFindRulesEngineOperatorByIdController,
  AutomationFindRulesEngineOperatorController,
  AutomationGetRulesEngineOperatorsController,
  AutomationPaginateRulesEngineOperatorsController,
  AutomationUpdateRulesEngineOperatorByIdController,
};

// 3 - export resolvers
export {
  AutomationFindRulesEngineOperatorByIdResolver,
  AutomationFindRulesEngineOperatorResolver,
  AutomationGetRulesEngineOperatorsResolver,
  AutomationPaginateRulesEngineOperatorsResolver,
  AutomationUpdateRulesEngineOperatorByIdResolver,
};

// 4 - import controllers
import { AutomationFindRulesEngineOperatorByIdController } from './controllers/automation-find-rules-engine-operator-by-id.controller.js';
import { AutomationFindRulesEngineOperatorController } from './controllers/automation-find-rules-engine-operator.controller.js';
import { AutomationGetRulesEngineOperatorsController } from './controllers/automation-get-rules-engine-operators.controller.js';
import { AutomationPaginateRulesEngineOperatorsController } from './controllers/automation-paginate-rules-engine-operators.controller.js';
import { AutomationUpdateRulesEngineOperatorByIdController } from './controllers/automation-update-rules-engine-operator-by-id.controller.js';

// 5 - import resolvers
import { AutomationFindRulesEngineOperatorByIdResolver } from './resolvers/automation-find-rules-engine-operator-by-id.resolver.js';
import { AutomationFindRulesEngineOperatorResolver } from './resolvers/automation-find-rules-engine-operator.resolver.js';
import { AutomationGetRulesEngineOperatorsResolver } from './resolvers/automation-get-rules-engine-operators.resolver.js';
import { AutomationPaginateRulesEngineOperatorsResolver } from './resolvers/automation-paginate-rules-engine-operators.resolver.js';
import { AutomationUpdateRulesEngineOperatorByIdResolver } from './resolvers/automation-update-rules-engine-operator-by-id.resolver.js';

export const AutomationRulesEngineOperatorApiControllers = [
  AutomationPaginateRulesEngineOperatorsController,
  AutomationGetRulesEngineOperatorsController,
  AutomationFindRulesEngineOperatorByIdController,
  AutomationFindRulesEngineOperatorController,
  AutomationUpdateRulesEngineOperatorByIdController,
];

export const AutomationRulesEngineOperatorApiResolvers = [
  AutomationPaginateRulesEngineOperatorsResolver,
  AutomationGetRulesEngineOperatorsResolver,
  AutomationFindRulesEngineOperatorByIdResolver,
  AutomationFindRulesEngineOperatorResolver,
  AutomationUpdateRulesEngineOperatorByIdResolver,
];
