/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import {
  AutomationRulesEngineEntity,
  AutomationUpdateRulesEngineEntityByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineEntityByIdHandler } from '@app/automation/rules-engine-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineEntity.update')
export class AutomationUpdateRulesEngineEntityByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineEntityByIdHandler) {}

  @Mutation('automationUpdateRulesEngineEntityById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineEntityByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineEntity> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
