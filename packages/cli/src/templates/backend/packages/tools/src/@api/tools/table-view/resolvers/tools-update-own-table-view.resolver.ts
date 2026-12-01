/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView, ToolsUpdateOwnTableViewInput } from '@api/graphql.js';
import { ToolsUpdateOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsUpdateOwnTableViewResolver {
  constructor(private readonly handler: ToolsUpdateOwnTableViewHandler) {}

  // Authenticated only: ownership and the list's read permission are checked inside the handler.
  @Mutation('toolsUpdateOwnTableView')
  async main(
    @Args('payload') payload: ToolsUpdateOwnTableViewInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
