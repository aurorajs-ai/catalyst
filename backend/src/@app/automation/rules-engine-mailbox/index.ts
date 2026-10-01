/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AutomationDrizzleRulesEngineMailboxRepository } from './infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.repository.js';
export { automationRulesEngineMailboxTable } from './infrastructure/drizzle/automation-drizzle-rules-engine-mailbox.schema.js';

// 3 - import services
import { AutomationCreateRulesEngineMailboxService } from './application/create/automation-create-rules-engine-mailbox.service.js';
import { AutomationCreateRulesEngineMailboxesService } from './application/create/automation-create-rules-engine-mailboxes.service.js';
import { AutomationDeleteRulesEngineMailboxByIdService } from './application/delete/automation-delete-rules-engine-mailbox-by-id.service.js';
import { AutomationDeleteRulesEngineMailboxesService } from './application/delete/automation-delete-rules-engine-mailboxes.service.js';
import { AutomationFindRulesEngineMailboxByIdService } from './application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationFindRulesEngineMailboxService } from './application/find/automation-find-rules-engine-mailbox.service.js';
import { AutomationGetRulesEngineMailboxesService } from './application/get/automation-get-rules-engine-mailboxes.service.js';
import { AutomationPaginateRulesEngineMailboxesService } from './application/paginate/automation-paginate-rules-engine-mailboxes.service.js';
import { AutomationUpdateRulesEngineMailboxByIdService } from './application/update/automation-update-rules-engine-mailbox-by-id.service.js';
import { AutomationUpdateRulesEngineMailboxesService } from './application/update/automation-update-rules-engine-mailboxes.service.js';
import { AutomationUpsertRulesEngineMailboxService } from './application/upsert/automation-upsert-rules-engine-mailbox.service.js';

// 4 - import handlers
import { AutomationCreateRulesEngineMailboxHandler } from './application/create/automation-create-rules-engine-mailbox.handler.js';
import { AutomationCreateRulesEngineMailboxesHandler } from './application/create/automation-create-rules-engine-mailboxes.handler.js';
import { AutomationDeleteRulesEngineMailboxByIdHandler } from './application/delete/automation-delete-rules-engine-mailbox-by-id.handler.js';
import { AutomationDeleteRulesEngineMailboxesHandler } from './application/delete/automation-delete-rules-engine-mailboxes.handler.js';
import { AutomationFindRulesEngineMailboxByIdHandler } from './application/find/automation-find-rules-engine-mailbox-by-id.handler.js';
import { AutomationFindRulesEngineMailboxHandler } from './application/find/automation-find-rules-engine-mailbox.handler.js';
import { AutomationGetRulesEngineMailboxesHandler } from './application/get/automation-get-rules-engine-mailboxes.handler.js';
import { AutomationPaginateRulesEngineMailboxesHandler } from './application/paginate/automation-paginate-rules-engine-mailboxes.handler.js';
import { AutomationUpdateRulesEngineMailboxByIdHandler } from './application/update/automation-update-rules-engine-mailbox-by-id.handler.js';
import { AutomationUpdateRulesEngineMailboxesHandler } from './application/update/automation-update-rules-engine-mailboxes.handler.js';
import { AutomationUpsertRulesEngineMailboxHandler } from './application/upsert/automation-upsert-rules-engine-mailbox.handler.js';

// 5 - export services
export {
  AutomationCreateRulesEngineMailboxesService,
  AutomationCreateRulesEngineMailboxService,
  AutomationDeleteRulesEngineMailboxByIdService,
  AutomationDeleteRulesEngineMailboxesService,
  AutomationFindRulesEngineMailboxByIdService,
  AutomationFindRulesEngineMailboxService,
  AutomationGetRulesEngineMailboxesService,
  AutomationPaginateRulesEngineMailboxesService,
  AutomationUpdateRulesEngineMailboxByIdService,
  AutomationUpdateRulesEngineMailboxesService,
  AutomationUpsertRulesEngineMailboxService,
};

// 6 - export handlers
export {
  AutomationCreateRulesEngineMailboxesHandler,
  AutomationCreateRulesEngineMailboxHandler,
  AutomationDeleteRulesEngineMailboxByIdHandler,
  AutomationDeleteRulesEngineMailboxesHandler,
  AutomationFindRulesEngineMailboxByIdHandler,
  AutomationFindRulesEngineMailboxHandler,
  AutomationGetRulesEngineMailboxesHandler,
  AutomationPaginateRulesEngineMailboxesHandler,
  AutomationUpdateRulesEngineMailboxByIdHandler,
  AutomationUpdateRulesEngineMailboxesHandler,
  AutomationUpsertRulesEngineMailboxHandler,
};

export const AutomationRulesEngineMailboxHandlers = [
  AutomationCreateRulesEngineMailboxHandler,
  AutomationCreateRulesEngineMailboxesHandler,
  AutomationPaginateRulesEngineMailboxesHandler,
  AutomationGetRulesEngineMailboxesHandler,
  AutomationFindRulesEngineMailboxByIdHandler,
  AutomationFindRulesEngineMailboxHandler,
  AutomationUpdateRulesEngineMailboxByIdHandler,
  AutomationUpdateRulesEngineMailboxesHandler,
  AutomationUpsertRulesEngineMailboxHandler,
  AutomationDeleteRulesEngineMailboxByIdHandler,
  AutomationDeleteRulesEngineMailboxesHandler,
];

export const AutomationRulesEngineMailboxServices = [
  AutomationCreateRulesEngineMailboxService,
  AutomationCreateRulesEngineMailboxesService,
  AutomationPaginateRulesEngineMailboxesService,
  AutomationGetRulesEngineMailboxesService,
  AutomationFindRulesEngineMailboxService,
  AutomationFindRulesEngineMailboxByIdService,
  AutomationUpdateRulesEngineMailboxByIdService,
  AutomationUpdateRulesEngineMailboxesService,
  AutomationUpsertRulesEngineMailboxService,
  AutomationDeleteRulesEngineMailboxByIdService,
  AutomationDeleteRulesEngineMailboxesService,
];
