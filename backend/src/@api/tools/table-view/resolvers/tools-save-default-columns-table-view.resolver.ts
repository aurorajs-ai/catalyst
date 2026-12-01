/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSaveDefaultColumnsInput, ToolsTableView } from '@api/graphql.js';
import { ToolsSaveDefaultColumnsTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsSaveDefaultColumnsTableViewResolver {
  constructor(private readonly handler: ToolsSaveDefaultColumnsTableViewHandler) {}

  // Authenticated only: the default view belongs to the account of the token and the list's read
  // permission is derived from the tableId inside the handler.
  @Mutation('toolsSaveDefaultColumnsTableView')
  async main(
    @Args('payload') payload: ToolsSaveDefaultColumnsInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
