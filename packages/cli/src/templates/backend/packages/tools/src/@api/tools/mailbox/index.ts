/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateMailboxDto } from './dto/tools-create-mailbox.dto.js';
export { ToolsMailboxDto } from './dto/tools-mailbox.dto.js';
export { ToolsTestInboundConnectionMailboxDto } from './dto/tools-test-inbound-connection-mailbox.dto.js';
export { ToolsTestOutboundConnectionMailboxDto } from './dto/tools-test-outbound-connection-mailbox.dto.js';
export { ToolsTestUnsavedInboundConnectionMailboxDto } from './dto/tools-test-unsaved-inbound-connection-mailbox.dto.js';
export { ToolsTestUnsavedOutboundConnectionMailboxDto } from './dto/tools-test-unsaved-outbound-connection-mailbox.dto.js';
export { ToolsUpdateMailboxByIdDto } from './dto/tools-update-mailbox-by-id.dto.js';
export { ToolsUpdateMailboxesDto } from './dto/tools-update-mailboxes.dto.js';

// 2 - export controllers
export {
  ToolsCreateMailboxController,
  ToolsDeleteMailboxByIdController,
  ToolsDeleteMailboxesController,
  ToolsFindMailboxByIdController,
  ToolsFindMailboxController,
  ToolsGetMailboxesController,
  ToolsGetSecretTemplateMailboxController,
  ToolsPaginateMailboxesController,
  ToolsTestInboundConnectionMailboxController,
  ToolsTestOutboundConnectionMailboxController,
  ToolsTestUnsavedInboundConnectionMailboxController,
  ToolsTestUnsavedOutboundConnectionMailboxController,
  ToolsUpdateMailboxByIdController,
};

// 3 - export resolvers
export {
  ToolsCreateMailboxResolver,
  ToolsDeleteMailboxByIdResolver,
  ToolsDeleteMailboxesResolver,
  ToolsFindMailboxByIdResolver,
  ToolsFindMailboxResolver,
  ToolsGetMailboxesResolver,
  ToolsGetSecretTemplateMailboxResolver,
  ToolsPaginateMailboxesResolver,
  ToolsTestInboundConnectionMailboxResolver,
  ToolsTestOutboundConnectionMailboxResolver,
  ToolsTestUnsavedInboundConnectionMailboxResolver,
  ToolsTestUnsavedOutboundConnectionMailboxResolver,
  ToolsUpdateMailboxByIdResolver,
};

// 4 - import controllers
import { ToolsCreateMailboxController } from './controllers/tools-create-mailbox.controller.js';
import { ToolsDeleteMailboxByIdController } from './controllers/tools-delete-mailbox-by-id.controller.js';
import { ToolsDeleteMailboxesController } from './controllers/tools-delete-mailboxes.controller.js';
import { ToolsFindMailboxByIdController } from './controllers/tools-find-mailbox-by-id.controller.js';
import { ToolsFindMailboxController } from './controllers/tools-find-mailbox.controller.js';
import { ToolsGetMailboxesController } from './controllers/tools-get-mailboxes.controller.js';
import { ToolsGetSecretTemplateMailboxController } from './controllers/tools-get-secret-template-mailbox.controller.js';
import { ToolsPaginateMailboxesController } from './controllers/tools-paginate-mailboxes.controller.js';
import { ToolsTestInboundConnectionMailboxController } from './controllers/tools-test-inbound-connection-mailbox.controller.js';
import { ToolsTestOutboundConnectionMailboxController } from './controllers/tools-test-outbound-connection-mailbox.controller.js';
import { ToolsTestUnsavedInboundConnectionMailboxController } from './controllers/tools-test-unsaved-inbound-connection-mailbox.controller.js';
import { ToolsTestUnsavedOutboundConnectionMailboxController } from './controllers/tools-test-unsaved-outbound-connection-mailbox.controller.js';
import { ToolsUpdateMailboxByIdController } from './controllers/tools-update-mailbox-by-id.controller.js';

// 5 - import resolvers
import { ToolsCreateMailboxResolver } from './resolvers/tools-create-mailbox.resolver.js';
import { ToolsDeleteMailboxByIdResolver } from './resolvers/tools-delete-mailbox-by-id.resolver.js';
import { ToolsDeleteMailboxesResolver } from './resolvers/tools-delete-mailboxes.resolver.js';
import { ToolsFindMailboxByIdResolver } from './resolvers/tools-find-mailbox-by-id.resolver.js';
import { ToolsFindMailboxResolver } from './resolvers/tools-find-mailbox.resolver.js';
import { ToolsGetMailboxesResolver } from './resolvers/tools-get-mailboxes.resolver.js';
import { ToolsGetSecretTemplateMailboxResolver } from './resolvers/tools-get-secret-template-mailbox.resolver.js';
import { ToolsPaginateMailboxesResolver } from './resolvers/tools-paginate-mailboxes.resolver.js';
import { ToolsTestInboundConnectionMailboxResolver } from './resolvers/tools-test-inbound-connection-mailbox.resolver.js';
import { ToolsTestOutboundConnectionMailboxResolver } from './resolvers/tools-test-outbound-connection-mailbox.resolver.js';
import { ToolsTestUnsavedInboundConnectionMailboxResolver } from './resolvers/tools-test-unsaved-inbound-connection-mailbox.resolver.js';
import { ToolsTestUnsavedOutboundConnectionMailboxResolver } from './resolvers/tools-test-unsaved-outbound-connection-mailbox.resolver.js';
import { ToolsUpdateMailboxByIdResolver } from './resolvers/tools-update-mailbox-by-id.resolver.js';

export const ToolsMailboxApiControllers = [
  ToolsCreateMailboxController,
  ToolsPaginateMailboxesController,
  ToolsGetMailboxesController,
  ToolsFindMailboxByIdController,
  ToolsFindMailboxController,
  ToolsUpdateMailboxByIdController,
  ToolsDeleteMailboxByIdController,
  ToolsDeleteMailboxesController,
  ToolsTestInboundConnectionMailboxController,
  ToolsTestOutboundConnectionMailboxController,
  ToolsTestUnsavedInboundConnectionMailboxController,
  ToolsTestUnsavedOutboundConnectionMailboxController,
  ToolsGetSecretTemplateMailboxController,
];

export const ToolsMailboxApiResolvers = [
  ToolsCreateMailboxResolver,
  ToolsPaginateMailboxesResolver,
  ToolsGetMailboxesResolver,
  ToolsFindMailboxByIdResolver,
  ToolsFindMailboxResolver,
  ToolsUpdateMailboxByIdResolver,
  ToolsDeleteMailboxByIdResolver,
  ToolsDeleteMailboxesResolver,
  ToolsTestInboundConnectionMailboxResolver,
  ToolsTestOutboundConnectionMailboxResolver,
  ToolsTestUnsavedInboundConnectionMailboxResolver,
  ToolsTestUnsavedOutboundConnectionMailboxResolver,
  ToolsGetSecretTemplateMailboxResolver,
];
