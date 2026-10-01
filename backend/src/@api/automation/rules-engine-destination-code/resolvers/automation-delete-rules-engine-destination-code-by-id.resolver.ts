/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodeByIdHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCode.delete')
export class AutomationDeleteRulesEngineDestinationCodeByIdResolver {
  constructor(private readonly handler: AutomationDeleteRulesEngineDestinationCodeByIdHandler) {}

  @Mutation('automationDeleteRulesEngineDestinationCodeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
