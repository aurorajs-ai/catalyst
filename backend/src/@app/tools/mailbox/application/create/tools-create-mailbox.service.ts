/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsDrizzleMailboxRepository } from '@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ToolsCreateMailboxPayload } from '../tools-mailbox.payload-types.js';

@Injectable()
export class ToolsCreateMailboxService {
  constructor(private readonly repository: ToolsDrizzleMailboxRepository) {}

  async main(payload: ToolsCreateMailboxPayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
