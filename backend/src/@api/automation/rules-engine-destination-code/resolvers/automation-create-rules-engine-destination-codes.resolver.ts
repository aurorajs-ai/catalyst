/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationCreateRulesEngineDestinationCodeInput } from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.create')
export class AutomationCreateRulesEngineDestinationCodesResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineDestinationCodesHandler) {}

  @Mutation('automationCreateRulesEngineDestinationCodes')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineDestinationCodeInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
