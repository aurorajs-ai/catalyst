/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsDeleteMailboxByIdService } from '@app/tools/mailbox/application/delete/tools-delete-mailbox-by-id.service.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { toolsMailboxTranslateDeleteError } from '@app/tools/mailbox/shared/functions/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteMailboxByIdService,
    private readonly findByIdService: ToolsFindMailboxByIdService,
  ) {}

  @EmitEvent('tools.mailbox.deleted')
  @Format(ToolsMailboxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox> {
    const mailbox = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!mailbox) {
      throw new NotFoundException(`ToolsMailbox with id: ${id}, not found`);
    }

    // #region customizations
    try {
      await this.deleteByIdService.main(id, constraint, handlerMeta);
    } catch (error) {
      throw toolsMailboxTranslateDeleteError(error);
    }
    // #endregion

    return mailbox;
  }
}
