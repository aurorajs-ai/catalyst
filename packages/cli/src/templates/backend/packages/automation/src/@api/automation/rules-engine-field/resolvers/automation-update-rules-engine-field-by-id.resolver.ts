/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import {
  AutomationRulesEngineField,
  AutomationUpdateRulesEngineFieldByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineFieldByIdHandler } from '@app/automation/rules-engine-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineField.update')
export class AutomationUpdateRulesEngineFieldByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineFieldByIdHandler) {}

  @Mutation('automationUpdateRulesEngineFieldById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineFieldByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineField> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
