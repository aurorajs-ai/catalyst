/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineDestinationCodeByIdHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.update')
export class AutomationUpdateRulesEngineDestinationCodeByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineDestinationCodeByIdHandler) {}

  @Mutation('automationUpdateRulesEngineDestinationCodeById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
