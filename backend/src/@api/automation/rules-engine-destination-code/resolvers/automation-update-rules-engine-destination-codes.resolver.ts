/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodesInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.update')
export class AutomationUpdateRulesEngineDestinationCodesResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineDestinationCodesHandler) {}

  @Mutation('automationUpdateRulesEngineDestinationCodes')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDestinationCodesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCode[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
