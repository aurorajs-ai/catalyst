/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsCreateMailboxInput, ToolsMailbox } from '@api/graphql.js';
import { ToolsCreateMailboxService } from '@app/tools/mailbox/application/create/tools-create-mailbox.service.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { toolsMailboxResolveDirections } from '@app/tools/mailbox/shared/functions/index.js';
import { MailboxCatalogProviders } from '@aurora/modules/mailbox/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateMailboxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateMailboxService,
    private readonly findByIdService: ToolsFindMailboxByIdService,
    // #region customizations
    private readonly mailboxProviders: MailboxCatalogProviders,
    // #endregion
  ) {}

  /**
   * @rule BR-TOOLS-MAILBOX-001
   */
  @EmitEvent('tools.mailbox.created')
  @ApplySchema({ schema: ToolsMailboxFieldSchema, operation: 'create' })
  async main(payload: ToolsCreateMailboxInput, handlerMeta?: HandlerMeta): Promise<ToolsMailbox> {
    // #region customizations
    // Runs AFTER @ApplySchema: the secrets arrive encrypted and no status can be present.
    const resolved = toolsMailboxResolveDirections(this.mailboxProviders, null, payload);
    await this.createService.main(resolved, handlerMeta);
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
