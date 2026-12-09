/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox } from '@api/graphql.js';
import { ToolsDrizzleMailboxRepository } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetMailboxesService {
  constructor(private readonly repository: ToolsDrizzleMailboxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMailbox[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
