/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsDrizzleMailboxRepository } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindMailboxByIdService {
  constructor(private readonly repository: ToolsDrizzleMailboxRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox> {
    const mailbox = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return mailbox;
  }
}
