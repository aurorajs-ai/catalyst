/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsFindTableViewByIdHandler } from '@app/tools/table-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.tableView.get')
export class ToolsFindTableViewByIdResolver {
  constructor(private readonly handler: ToolsFindTableViewByIdHandler) {}

  @Query('toolsFindTableViewById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsTableView> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
