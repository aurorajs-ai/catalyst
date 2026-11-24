/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsCreateMailboxInput, ToolsMailbox } from '@api/graphql.js';
import { ToolsCreateMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.create')
export class ToolsCreateMailboxResolver {
  constructor(private readonly handler: ToolsCreateMailboxHandler) {}

  @Mutation('toolsCreateMailbox')
  async main(
    @Args('payload') payload: ToolsCreateMailboxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsMailbox> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
