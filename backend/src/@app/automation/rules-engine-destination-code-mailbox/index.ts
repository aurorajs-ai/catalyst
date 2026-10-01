/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineDestinationCodeMailboxRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.repository.js';
export { automationRulesEngineDestinationCodeMailboxTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-destination-code-mailbox.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineDestinationCodeMailboxService } from './application/create/automation-create-rules-engine-destination-code-mailbox.service.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxesService } from './application/create/automation-create-rules-engine-destination-code-mailboxes.service.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxByIdService } from './application/delete/automation-delete-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxesService } from './application/delete/automation-delete-rules-engine-destination-code-mailboxes.service.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdService } from './application/find/automation-find-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationFindRulesEngineDestinationCodeMailboxService } from './application/find/automation-find-rules-engine-destination-code-mailbox.service.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesService } from './application/get/automation-get-rules-engine-destination-code-mailboxes.service.js';
import { AutomationPaginateRulesEngineDestinationCodeMailboxesService } from './application/paginate/automation-paginate-rules-engine-destination-code-mailboxes.service.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdService } from './application/update/automation-update-rules-engine-destination-code-mailbox-by-id.service.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxesService } from './application/update/automation-update-rules-engine-destination-code-mailboxes.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineDestinationCodeMailboxHandler } from './application/create/automation-create-rules-engine-destination-code-mailbox.handler.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxesHandler } from './application/create/automation-create-rules-engine-destination-code-mailboxes.handler.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler } from './application/delete/automation-delete-rules-engine-destination-code-mailbox-by-id.handler.js';
import { AutomationDeleteRulesEngineDestinationCodeMailboxesHandler } from './application/delete/automation-delete-rules-engine-destination-code-mailboxes.handler.js';
import { AutomationFindRulesEngineDestinationCodeMailboxByIdHandler } from './application/find/automation-find-rules-engine-destination-code-mailbox-by-id.handler.js';
import { AutomationFindRulesEngineDestinationCodeMailboxHandler } from './application/find/automation-find-rules-engine-destination-code-mailbox.handler.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesHandler } from './application/get/automation-get-rules-engine-destination-code-mailboxes.handler.js';
import { AutomationPaginateRulesEngineDestinationCodeMailboxesHandler } from './application/paginate/automation-paginate-rules-engine-destination-code-mailboxes.handler.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler } from './application/update/automation-update-rules-engine-destination-code-mailbox-by-id.handler.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxesHandler } from './application/update/automation-update-rules-engine-destination-code-mailboxes.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineDestinationCodeMailboxesService,
  AutomationCreateRulesEngineDestinationCodeMailboxService,
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdService,
  AutomationDeleteRulesEngineDestinationCodeMailboxesService,
  AutomationFindRulesEngineDestinationCodeMailboxByIdService,
  AutomationFindRulesEngineDestinationCodeMailboxService,
  AutomationGetRulesEngineDestinationCodeMailboxesService,
  AutomationPaginateRulesEngineDestinationCodeMailboxesService,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdService,
  AutomationUpdateRulesEngineDestinationCodeMailboxesService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineDestinationCodeMailboxesHandler,
  AutomationCreateRulesEngineDestinationCodeMailboxHandler,
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationDeleteRulesEngineDestinationCodeMailboxesHandler,
  AutomationFindRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationFindRulesEngineDestinationCodeMailboxHandler,
  AutomationGetRulesEngineDestinationCodeMailboxesHandler,
  AutomationPaginateRulesEngineDestinationCodeMailboxesHandler,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationUpdateRulesEngineDestinationCodeMailboxesHandler,
};

export const AutomationRulesEngineDestinationCodeMailboxHandlers = [
  AutomationCreateRulesEngineDestinationCodeMailboxHandler,
  AutomationCreateRulesEngineDestinationCodeMailboxesHandler,
  AutomationPaginateRulesEngineDestinationCodeMailboxesHandler,
  AutomationGetRulesEngineDestinationCodeMailboxesHandler,
  AutomationFindRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationFindRulesEngineDestinationCodeMailboxHandler,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationUpdateRulesEngineDestinationCodeMailboxesHandler,
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdHandler,
  AutomationDeleteRulesEngineDestinationCodeMailboxesHandler,
];

export const AutomationRulesEngineDestinationCodeMailboxServices = [
  AutomationCreateRulesEngineDestinationCodeMailboxService,
  AutomationCreateRulesEngineDestinationCodeMailboxesService,
  AutomationPaginateRulesEngineDestinationCodeMailboxesService,
  AutomationGetRulesEngineDestinationCodeMailboxesService,
  AutomationFindRulesEngineDestinationCodeMailboxService,
  AutomationFindRulesEngineDestinationCodeMailboxByIdService,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdService,
  AutomationUpdateRulesEngineDestinationCodeMailboxesService,
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdService,
  AutomationDeleteRulesEngineDestinationCodeMailboxesService,
];
