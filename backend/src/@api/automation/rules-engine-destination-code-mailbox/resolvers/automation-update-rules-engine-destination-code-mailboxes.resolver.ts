/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationUpdateRulesEngineDestinationCodeMailboxesInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxesHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.update')
export class AutomationUpdateRulesEngineDestinationCodeMailboxesResolver {
  constructor(
    private readonly handler: AutomationUpdateRulesEngineDestinationCodeMailboxesHandler,
  ) {}

  @Mutation('automationUpdateRulesEngineDestinationCodeMailboxes')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDestinationCodeMailboxesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
