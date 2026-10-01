/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
} from '@api/graphql.js';
import { AutomationUpsertRulesEngineDestinationCodeHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.upsert')
export class AutomationUpsertRulesEngineDestinationCodeResolver {
  constructor(private readonly handler: AutomationUpsertRulesEngineDestinationCodeHandler) {}

  @Mutation('automationUpsertRulesEngineDestinationCode')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
