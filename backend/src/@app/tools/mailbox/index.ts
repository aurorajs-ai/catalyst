/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  ToolsCreateMailboxPayload,
  ToolsUpdateMailboxByIdPayload,
  ToolsUpdateMailboxesPayload,
} from './application/tools-mailbox.payload-types.js';
export { ToolsDrizzleMailboxRepository } from './infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
export { toolsMailboxTable } from './infrastructure/drizzle/tools-drizzle-mailbox.schema.js';

// 3 - import services
import { ToolsCreateMailboxService } from './application/create/tools-create-mailbox.service.js';
import { ToolsDeleteMailboxByIdService } from './application/delete/tools-delete-mailbox-by-id.service.js';
import { ToolsDeleteMailboxesService } from './application/delete/tools-delete-mailboxes.service.js';
import { ToolsFindMailboxByIdService } from './application/find/tools-find-mailbox-by-id.service.js';
import { ToolsFindMailboxService } from './application/find/tools-find-mailbox.service.js';
import { ToolsGetMailboxesService } from './application/get/tools-get-mailboxes.service.js';
import { ToolsPaginateMailboxesService } from './application/paginate/tools-paginate-mailboxes.service.js';
import { ToolsUpdateMailboxByIdService } from './application/update/tools-update-mailbox-by-id.service.js';

// 4 - import handlers
import { ToolsCreateMailboxHandler } from './application/create/tools-create-mailbox.handler.js';
import { ToolsDeleteMailboxByIdHandler } from './application/delete/tools-delete-mailbox-by-id.handler.js';
import { ToolsDeleteMailboxesHandler } from './application/delete/tools-delete-mailboxes.handler.js';
import { ToolsFindMailboxByIdHandler } from './application/find/tools-find-mailbox-by-id.handler.js';
import { ToolsFindMailboxHandler } from './application/find/tools-find-mailbox.handler.js';
import { ToolsGetSecretTemplateMailboxHandler } from './application/get-secret-template/tools-get-secret-template-mailbox.handler.js';
import { ToolsGetMailboxesHandler } from './application/get/tools-get-mailboxes.handler.js';
import { ToolsPaginateMailboxesHandler } from './application/paginate/tools-paginate-mailboxes.handler.js';
import { ToolsTestInboundConnectionMailboxHandler } from './application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.js';
import { ToolsTestOutboundConnectionMailboxHandler } from './application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.js';
import { ToolsTestUnsavedInboundConnectionMailboxHandler } from './application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.js';
import { ToolsTestUnsavedOutboundConnectionMailboxHandler } from './application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.js';
import { ToolsUpdateMailboxByIdHandler } from './application/update/tools-update-mailbox-by-id.handler.js';

// 5 - export services
export {
  ToolsCreateMailboxService,
  ToolsDeleteMailboxByIdService,
  ToolsDeleteMailboxesService,
  ToolsFindMailboxByIdService,
  ToolsFindMailboxService,
  ToolsGetMailboxesService,
  ToolsPaginateMailboxesService,
  ToolsUpdateMailboxByIdService,
};

// 6 - export handlers
export {
  ToolsCreateMailboxHandler,
  ToolsDeleteMailboxByIdHandler,
  ToolsDeleteMailboxesHandler,
  ToolsFindMailboxByIdHandler,
  ToolsFindMailboxHandler,
  ToolsGetMailboxesHandler,
  ToolsGetSecretTemplateMailboxHandler,
  ToolsPaginateMailboxesHandler,
  ToolsTestInboundConnectionMailboxHandler,
  ToolsTestOutboundConnectionMailboxHandler,
  ToolsTestUnsavedInboundConnectionMailboxHandler,
  ToolsTestUnsavedOutboundConnectionMailboxHandler,
  ToolsUpdateMailboxByIdHandler,
};

export const ToolsMailboxHandlers = [
  ToolsCreateMailboxHandler,
  ToolsPaginateMailboxesHandler,
  ToolsGetMailboxesHandler,
  ToolsFindMailboxByIdHandler,
  ToolsFindMailboxHandler,
  ToolsUpdateMailboxByIdHandler,
  ToolsDeleteMailboxByIdHandler,
  ToolsDeleteMailboxesHandler,
  ToolsTestInboundConnectionMailboxHandler,
  ToolsTestOutboundConnectionMailboxHandler,
  ToolsTestUnsavedInboundConnectionMailboxHandler,
  ToolsTestUnsavedOutboundConnectionMailboxHandler,
  ToolsGetSecretTemplateMailboxHandler,
];

export const ToolsMailboxServices = [
  ToolsCreateMailboxService,
  ToolsPaginateMailboxesService,
  ToolsGetMailboxesService,
  ToolsFindMailboxService,
  ToolsFindMailboxByIdService,
  ToolsUpdateMailboxByIdService,
  ToolsDeleteMailboxByIdService,
  ToolsDeleteMailboxesService,
];
