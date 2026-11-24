/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationFindRulesEngineEntityByIdHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineEntity.get')
export class AutomationFindRulesEngineEntityByIdResolver {
  constructor(private readonly handler: AutomationFindRulesEngineEntityByIdHandler) {}

  @Query('automationFindRulesEngineEntityById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineEntity> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
