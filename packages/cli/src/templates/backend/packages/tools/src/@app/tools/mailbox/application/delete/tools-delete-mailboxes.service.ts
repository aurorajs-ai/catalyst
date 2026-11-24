/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsDrizzleMailboxRepository } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteMailboxesService {
  constructor(private readonly repository: ToolsDrizzleMailboxRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const mailboxes = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (mailboxes.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
