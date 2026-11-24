/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindMailboxByIdHandler {
  constructor(private readonly findByIdService: ToolsFindMailboxByIdService) {}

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

    return mailbox;
  }
}
