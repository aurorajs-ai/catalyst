/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsDeleteOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsDeleteOwnTableViewResolver {
  constructor(private readonly handler: ToolsDeleteOwnTableViewHandler) {}

  // Authenticated only: ownership and the list's read permission are checked inside the handler.
  @Mutation('toolsDeleteOwnTableView')
  async main(
    @Args('id') id: string,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(id, currentAccount, { timezone });
  }
}
