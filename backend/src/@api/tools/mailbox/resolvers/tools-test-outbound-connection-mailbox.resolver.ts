/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestOutboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestOutboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.update')
export class ToolsTestOutboundConnectionMailboxResolver {
  constructor(private readonly handler: ToolsTestOutboundConnectionMailboxHandler) {}

  @Mutation('toolsTestOutboundConnectionMailbox')
  async main(
    @Args('payload') payload: ToolsTestOutboundConnectionMailboxInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsMailboxConnectionTestResult> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
