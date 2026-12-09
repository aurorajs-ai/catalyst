/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestUnsavedInboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedInboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.create', 'tools.mailbox.update')
export class ToolsTestUnsavedInboundConnectionMailboxResolver {
  constructor(private readonly handler: ToolsTestUnsavedInboundConnectionMailboxHandler) {}

  @Mutation('toolsTestUnsavedInboundConnectionMailbox')
  async main(
    @Args('payload') payload: ToolsTestUnsavedInboundConnectionMailboxInput,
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
