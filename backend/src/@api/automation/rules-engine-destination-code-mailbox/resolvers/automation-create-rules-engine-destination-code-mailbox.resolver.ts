/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeMailboxInput,
  AutomationRulesEngineDestinationCodeMailbox,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodeMailboxHandler } from '@app/automation/rules-engine-destination-code-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDestinationCodeMailbox.create')
export class AutomationCreateRulesEngineDestinationCodeMailboxResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineDestinationCodeMailboxHandler) {}

  @Mutation('automationCreateRulesEngineDestinationCodeMailbox')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineDestinationCodeMailboxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
