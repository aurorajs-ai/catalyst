/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationCreateRulesEngineMailboxInput,
  AutomationRulesEngineMailbox,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.create')
export class AutomationCreateRulesEngineMailboxResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineMailboxHandler) {}

  @Mutation('automationCreateRulesEngineMailbox')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineMailboxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
