/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.update')
export class AutomationUpdateRulesEngineDestinationCodeMailboxByIdResolver {
  constructor(
    private readonly handler: AutomationUpdateRulesEngineDestinationCodeMailboxByIdHandler,
  ) {}

  @Mutation('automationUpdateRulesEngineDestinationCodeMailboxById')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
