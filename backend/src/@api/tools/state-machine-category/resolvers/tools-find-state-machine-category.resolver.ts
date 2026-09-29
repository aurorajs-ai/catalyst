/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsFindStateMachineCategoryHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineCategory.get')
export class ToolsFindStateMachineCategoryResolver {
  constructor(private readonly handler: ToolsFindStateMachineCategoryHandler) {}

  @Query('toolsFindStateMachineCategory')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineCategory> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
