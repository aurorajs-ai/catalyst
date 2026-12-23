/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsStartAgentBatteryRunInput } from '@api/graphql.js';
import { ToolsStartAgentBatteryRunHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentBatteryRun.start')
export class ToolsStartAgentBatteryRunResolver {
  constructor(private readonly handler: ToolsStartAgentBatteryRunHandler) {}

  @Mutation('toolsStartAgentBatteryRun')
  async main(
    @Args('payload') payload: ToolsStartAgentBatteryRunInput,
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
