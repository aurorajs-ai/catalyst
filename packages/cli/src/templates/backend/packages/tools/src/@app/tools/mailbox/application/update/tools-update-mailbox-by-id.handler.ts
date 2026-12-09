/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox, ToolsUpdateMailboxByIdInput } from '@api/graphql.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { toolsMailboxResolveDirections } from '@app/tools/mailbox/shared/functions/index.js';
import { MailboxCatalogProviders } from '@aurora/modules/mailbox/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateMailboxByIdService,
    private readonly findByIdService: ToolsFindMailboxByIdService,
    // #region customizations
    private readonly mailboxProviders: MailboxCatalogProviders,
    // #endregion
  ) {}

  /**
   * @rule BR-TOOLS-MAILBOX-001
   */
  @EmitEvent('tools.mailbox.updated')
  @ApplySchema({ schema: ToolsMailboxFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateMailboxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox> {
    const mailbox = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!mailbox) {
      throw new NotFoundException(`ToolsMailbox with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    // #region customizations
    // The persisted record comes from the service, so its secrets are raw ciphertext, not masked.
    const resolved = toolsMailboxResolveDirections(this.mailboxProviders, mailbox, payload);
    // #endregion
    const dataToUpdate = Obj.diffAtomic(resolved, mailbox);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
