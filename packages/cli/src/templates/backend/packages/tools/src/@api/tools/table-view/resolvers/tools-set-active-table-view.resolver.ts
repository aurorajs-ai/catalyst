/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSetActiveTableViewInput, ToolsTableView } from '@api/graphql.js';
import { ToolsSetActiveTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsSetActiveTableViewResolver {
  constructor(private readonly handler: ToolsSetActiveTableViewHandler) {}

  // Authenticated only: the pointer lives in the default view of the account of the token and the
  // list's read permission is derived from the tableId inside the handler.
  @Mutation('toolsSetActiveTableView')
  async main(
    @Args('payload') payload: ToolsSetActiveTableViewInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
