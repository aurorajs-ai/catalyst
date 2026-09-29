/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsFindStateMachineCategoryByIdHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineCategory.get')
export class ToolsFindStateMachineCategoryByIdResolver {
  constructor(private readonly handler: ToolsFindStateMachineCategoryByIdHandler) {}

  @Query('toolsFindStateMachineCategoryById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsStateMachineCategory> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
