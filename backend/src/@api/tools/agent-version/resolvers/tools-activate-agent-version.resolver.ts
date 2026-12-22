/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsActivateAgentVersionInput } from '@api/graphql.js';
import { ToolsActivateAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentVersion.activate')
export class ToolsActivateAgentVersionResolver {
  constructor(private readonly handler: ToolsActivateAgentVersionHandler) {}

  @Mutation('toolsActivateAgentVersion')
  async main(
    @Args('payload') payload: ToolsActivateAgentVersionInput,
    @CurrentAccount() account: AuthenticatedAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(
      payload,
      { accountId: account.id, accountUsername: account.username },
      constraint,
      { timezone },
    );
  }
}
