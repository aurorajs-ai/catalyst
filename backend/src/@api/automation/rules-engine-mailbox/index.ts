/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
// 1 - export DTOs
export { AutomationCreateRulesEngineMailboxDto } from './dto/automation-create-rules-engine-mailbox.dto.js';
export { AutomationRulesEngineMailboxDto } from './dto/automation-rules-engine-mailbox.dto.js';
export { AutomationUpdateRulesEngineMailboxByIdDto } from './dto/automation-update-rules-engine-mailbox-by-id.dto.js';
export { AutomationUpdateRulesEngineMailboxesDto } from './dto/automation-update-rules-engine-mailboxes.dto.js';

// 2 - export controllers
export {
  AutomationCreateRulesEngineMailboxController,
  AutomationCreateRulesEngineMailboxesController,
  AutomationDeleteRulesEngineMailboxByIdController,
  AutomationDeleteRulesEngineMailboxesController,
  AutomationFindRulesEngineMailboxByIdController,
  AutomationFindRulesEngineMailboxController,
  AutomationGetRulesEngineMailboxesController,
  AutomationPaginateRulesEngineMailboxesController,
  AutomationUpdateRulesEngineMailboxByIdController,
  AutomationUpdateRulesEngineMailboxesController,
  AutomationUpsertRulesEngineMailboxController,
};

// 3 - export resolvers
export {
  AutomationCreateRulesEngineMailboxesResolver,
  AutomationCreateRulesEngineMailboxResolver,
  AutomationDeleteRulesEngineMailboxByIdResolver,
  AutomationDeleteRulesEngineMailboxesResolver,
  AutomationFindRulesEngineMailboxByIdResolver,
  AutomationFindRulesEngineMailboxResolver,
  AutomationGetRulesEngineMailboxesResolver,
  AutomationPaginateRulesEngineMailboxesResolver,
  AutomationUpdateRulesEngineMailboxByIdResolver,
  AutomationUpdateRulesEngineMailboxesResolver,
  AutomationUpsertRulesEngineMailboxResolver,
};

// 4 - import controllers
import { AutomationCreateRulesEngineMailboxController } from './controllers/automation-create-rules-engine-mailbox.controller.js';
import { AutomationCreateRulesEngineMailboxesController } from './controllers/automation-create-rules-engine-mailboxes.controller.js';
import { AutomationDeleteRulesEngineMailboxByIdController } from './controllers/automation-delete-rules-engine-mailbox-by-id.controller.js';
import { AutomationDeleteRulesEngineMailboxesController } from './controllers/automation-delete-rules-engine-mailboxes.controller.js';
import { AutomationFindRulesEngineMailboxByIdController } from './controllers/automation-find-rules-engine-mailbox-by-id.controller.js';
import { AutomationFindRulesEngineMailboxController } from './controllers/automation-find-rules-engine-mailbox.controller.js';
import { AutomationGetRulesEngineMailboxesController } from './controllers/automation-get-rules-engine-mailboxes.controller.js';
import { AutomationPaginateRulesEngineMailboxesController } from './controllers/automation-paginate-rules-engine-mailboxes.controller.js';
import { AutomationUpdateRulesEngineMailboxByIdController } from './controllers/automation-update-rules-engine-mailbox-by-id.controller.js';
import { AutomationUpdateRulesEngineMailboxesController } from './controllers/automation-update-rules-engine-mailboxes.controller.js';
import { AutomationUpsertRulesEngineMailboxController } from './controllers/automation-upsert-rules-engine-mailbox.controller.js';

// 5 - import resolvers
import { AutomationCreateRulesEngineMailboxResolver } from './resolvers/automation-create-rules-engine-mailbox.resolver.js';
import { AutomationCreateRulesEngineMailboxesResolver } from './resolvers/automation-create-rules-engine-mailboxes.resolver.js';
import { AutomationDeleteRulesEngineMailboxByIdResolver } from './resolvers/automation-delete-rules-engine-mailbox-by-id.resolver.js';
import { AutomationDeleteRulesEngineMailboxesResolver } from './resolvers/automation-delete-rules-engine-mailboxes.resolver.js';
import { AutomationFindRulesEngineMailboxByIdResolver } from './resolvers/automation-find-rules-engine-mailbox-by-id.resolver.js';
import { AutomationFindRulesEngineMailboxResolver } from './resolvers/automation-find-rules-engine-mailbox.resolver.js';
import { AutomationGetRulesEngineMailboxesResolver } from './resolvers/automation-get-rules-engine-mailboxes.resolver.js';
import { AutomationPaginateRulesEngineMailboxesResolver } from './resolvers/automation-paginate-rules-engine-mailboxes.resolver.js';
import { AutomationUpdateRulesEngineMailboxByIdResolver } from './resolvers/automation-update-rules-engine-mailbox-by-id.resolver.js';
import { AutomationUpdateRulesEngineMailboxesResolver } from './resolvers/automation-update-rules-engine-mailboxes.resolver.js';
import { AutomationUpsertRulesEngineMailboxResolver } from './resolvers/automation-upsert-rules-engine-mailbox.resolver.js';

export const AutomationRulesEngineMailboxApiControllers = [
  AutomationCreateRulesEngineMailboxController,
  AutomationCreateRulesEngineMailboxesController,
  AutomationPaginateRulesEngineMailboxesController,
  AutomationGetRulesEngineMailboxesController,
  AutomationFindRulesEngineMailboxByIdController,
  AutomationFindRulesEngineMailboxController,
  AutomationUpdateRulesEngineMailboxByIdController,
  AutomationUpdateRulesEngineMailboxesController,
  AutomationUpsertRulesEngineMailboxController,
  AutomationDeleteRulesEngineMailboxByIdController,
  AutomationDeleteRulesEngineMailboxesController,
];

export const AutomationRulesEngineMailboxApiResolvers = [
  AutomationCreateRulesEngineMailboxResolver,
  AutomationCreateRulesEngineMailboxesResolver,
  AutomationPaginateRulesEngineMailboxesResolver,
  AutomationGetRulesEngineMailboxesResolver,
  AutomationFindRulesEngineMailboxByIdResolver,
  AutomationFindRulesEngineMailboxResolver,
  AutomationUpdateRulesEngineMailboxByIdResolver,
  AutomationUpdateRulesEngineMailboxesResolver,
  AutomationUpsertRulesEngineMailboxResolver,
  AutomationDeleteRulesEngineMailboxByIdResolver,
  AutomationDeleteRulesEngineMailboxesResolver,
];
