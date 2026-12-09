/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsGetMailboxesService } from '@app/tools/mailbox/application/get/tools-get-mailboxes.service.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetMailboxesHandler {
  constructor(private readonly getService: ToolsGetMailboxesService) {}

  @Format(ToolsMailboxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
