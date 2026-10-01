/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeInput,
  AutomationRulesEngineDestinationCode,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodeHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.create')
export class AutomationCreateRulesEngineDestinationCodeResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineDestinationCodeHandler) {}

  @Mutation('automationCreateRulesEngineDestinationCode')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineDestinationCodeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
