/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsCreateOwnTableViewInput, ToolsTableView } from '@api/graphql.js';
import { ToolsCreateOwnTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsCreateOwnTableViewResolver {
  constructor(private readonly handler: ToolsCreateOwnTableViewHandler) {}

  // Authenticated only: the owner is the account of the token and the list's read permission is
  // derived from the tableId inside the handler.
  @Mutation('toolsCreateOwnTableView')
  async main(
    @Args('payload') payload: ToolsCreateOwnTableViewInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
