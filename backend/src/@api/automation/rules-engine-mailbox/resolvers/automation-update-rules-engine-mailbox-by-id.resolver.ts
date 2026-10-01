/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineMailboxByIdHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.update')
export class AutomationUpdateRulesEngineMailboxByIdResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineMailboxByIdHandler) {}

  @Mutation('automationUpdateRulesEngineMailboxById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineMailboxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
