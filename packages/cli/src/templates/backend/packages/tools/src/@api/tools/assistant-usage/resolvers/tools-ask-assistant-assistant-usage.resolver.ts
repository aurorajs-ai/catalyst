/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ToolsAskAssistantInput, ToolsAssistantAnswer } from '@api/graphql.js';
import { ToolsAskAssistantAssistantUsageHandler } from '@app/tools/assistant-usage/index.js';
import { Auth } from '@aurora/decorators/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel (HR-MODGRAPH-001): `domain/ports` is
// contracts-only.
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.assistant.ask')
export class ToolsAskAssistantAssistantUsageResolver {
  constructor(private readonly handler: ToolsAskAssistantAssistantUsageHandler) {}

  // The principal comes from the token, never from the payload.
  @Mutation('toolsAskAssistantAssistantUsage')
  async main(
    @Args('payload') payload: ToolsAskAssistantInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsAssistantAnswer> {
    return await this.handler.main(
      payload,
      {
        accountId: currentAccount.id,
        accountUsername: currentAccount.username,
        roleIds: currentAccount.roles.map((role) => role.id),
        permissions: currentAccount.dPermissions.all,
      },
      { timezone },
    );
  }
}
