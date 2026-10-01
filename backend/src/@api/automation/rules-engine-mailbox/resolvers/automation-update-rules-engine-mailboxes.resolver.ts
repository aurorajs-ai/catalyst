/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxesInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.update')
export class AutomationUpdateRulesEngineMailboxesResolver {
  constructor(private readonly handler: AutomationUpdateRulesEngineMailboxesHandler) {}

  @Mutation('automationUpdateRulesEngineMailboxes')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineMailboxesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineMailbox[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
