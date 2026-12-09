/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsDeleteMailboxesService } from '@app/tools/mailbox/application/delete/tools-delete-mailboxes.service.js';
import { ToolsGetMailboxesService } from '@app/tools/mailbox/application/get/tools-get-mailboxes.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { toolsMailboxTranslateDeleteError } from '@app/tools/mailbox/shared/functions/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteMailboxesService,
    private readonly getService: ToolsGetMailboxesService,
  ) {}

  @EmitEvent('tools.mailbox.deleted')
  @Format(ToolsMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox[]> {
    const mailboxes = await this.getService.main(queryStatement, constraint, handlerMeta);

    // #region customizations
    try {
      await this.deleteService.main(queryStatement, constraint, handlerMeta);
    } catch (error) {
      throw toolsMailboxTranslateDeleteError(error);
    }
    // #endregion

    return mailboxes;
  }
}
