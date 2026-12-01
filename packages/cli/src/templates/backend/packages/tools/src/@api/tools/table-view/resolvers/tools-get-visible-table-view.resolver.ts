/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsGetVisibleTableViewHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class ToolsGetVisibleTableViewResolver {
  constructor(private readonly handler: ToolsGetVisibleTableViewHandler) {}

  // Authenticated only: the list's read permission is derived from the tableId inside the handler.
  @Query('toolsGetVisibleTableView')
  async main(
    @Args('tableId') tableId: string,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView[]> {
    return await this.handler.main(tableId, currentAccount, { timezone });
  }
}
