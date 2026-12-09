/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsFindMailboxService } from '@app/tools/mailbox/application/find/tools-find-mailbox.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindMailboxHandler {
  constructor(private readonly findService: ToolsFindMailboxService) {}

  @Format(ToolsMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox> {
    const mailbox = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!mailbox) {
      throw new NotFoundException(`ToolsMailbox not found`);
    }

    return mailbox;
  }
}
