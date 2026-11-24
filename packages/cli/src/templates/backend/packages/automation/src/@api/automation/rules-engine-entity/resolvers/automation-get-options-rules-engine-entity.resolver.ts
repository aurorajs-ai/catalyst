/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the payload is
 * AutomationGetOptionsRulesEngineEntityInput and the query returns the options (code and label)
 * of one field or action parameter.
 */
import {
  AutomationGetOptionsRulesEngineEntityInput,
  AutomationRulesEngineOption,
} from '@api/graphql.js';
import { AutomationGetOptionsRulesEngineEntityHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineEntity.get')
export class AutomationGetOptionsRulesEngineEntityResolver {
  constructor(private readonly handler: AutomationGetOptionsRulesEngineEntityHandler) {}

  @Query('automationGetOptionsRulesEngineEntity')
  async main(
    @Args('payload') payload: AutomationGetOptionsRulesEngineEntityInput,
    @Timezone() timezone?: string,
  ): Promise<AutomationRulesEngineOption[]> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
