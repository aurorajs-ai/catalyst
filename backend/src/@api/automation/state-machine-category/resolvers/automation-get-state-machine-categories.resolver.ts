/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationGetStateMachineCategoriesHandler } from '@app/automation/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.stateMachineCategory.get')
export class AutomationGetStateMachineCategoriesResolver {
  constructor(private readonly handler: AutomationGetStateMachineCategoriesHandler) {}

  @Query('automationGetStateMachineCategories')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationStateMachineCategory[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
