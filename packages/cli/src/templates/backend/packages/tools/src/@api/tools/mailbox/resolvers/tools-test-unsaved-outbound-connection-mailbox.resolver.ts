/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import {
  ToolsMailboxConnectionTestResult,
  ToolsTestUnsavedOutboundConnectionMailboxInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedOutboundConnectionMailboxHandler } from '@app/tools/mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.mailbox.create', 'tools.mailbox.update')
export class ToolsTestUnsavedOutboundConnectionMailboxResolver {
  constructor(private readonly handler: ToolsTestUnsavedOutboundConnectionMailboxHandler) {}

  @Mutation('toolsTestUnsavedOutboundConnectionMailbox')
  async main(
    @Args('payload') payload: ToolsTestUnsavedOutboundConnectionMailboxInput,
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
