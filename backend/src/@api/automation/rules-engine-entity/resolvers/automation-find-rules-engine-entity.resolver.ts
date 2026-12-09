/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationFindRulesEngineEntityHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineEntity.get')
export class AutomationFindRulesEngineEntityResolver {
  constructor(private readonly handler: AutomationFindRulesEngineEntityHandler) {}

  @Query('automationFindRulesEngineEntity')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineEntity> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
