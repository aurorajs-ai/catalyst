/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateStateMachineCategoriesHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineCategory.get')
export class ToolsPaginateStateMachineCategoriesResolver {
  constructor(private readonly handler: ToolsPaginateStateMachineCategoriesHandler) {}

  @Query('toolsPaginateStateMachineCategories')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
