/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { ToolsMailbox, ToolsUpdateMailboxByIdInput } from '@api/graphql.js';
import { ToolsUpdateMailboxByIdHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.update')
export class ToolsUpdateMailboxByIdResolver {
  constructor(private readonly handler: ToolsUpdateMailboxByIdHandler) {}

  @Mutation('toolsUpdateMailboxById')
  async main(
    @Args('payload') payload: ToolsUpdateMailboxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsMailbox> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
