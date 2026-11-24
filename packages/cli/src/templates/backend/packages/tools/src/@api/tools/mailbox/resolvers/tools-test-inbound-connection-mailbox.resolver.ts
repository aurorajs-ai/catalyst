/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestInboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestInboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.update')
export class ToolsTestInboundConnectionMailboxResolver {
  constructor(private readonly handler: ToolsTestInboundConnectionMailboxHandler) {}

  @Mutation('toolsTestInboundConnectionMailbox')
  async main(
    @Args('payload') payload: ToolsTestInboundConnectionMailboxInput,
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
