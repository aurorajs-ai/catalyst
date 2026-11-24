/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsDrizzleMailboxRepository } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsUpdateMailboxByIdPayload } from '../tools-mailbox.payload-types.js';

@Injectable()
export class ToolsUpdateMailboxByIdService {
  constructor(private readonly repository: ToolsDrizzleMailboxRepository) {}

  async main(
    payload: ToolsUpdateMailboxByIdPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
