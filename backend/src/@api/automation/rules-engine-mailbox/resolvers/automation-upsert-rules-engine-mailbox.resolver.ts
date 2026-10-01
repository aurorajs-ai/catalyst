/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationUpsertRulesEngineMailboxHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.upsert')
export class AutomationUpsertRulesEngineMailboxResolver {
  constructor(private readonly handler: AutomationUpsertRulesEngineMailboxHandler) {}

  @Mutation('automationUpsertRulesEngineMailbox')
  async main(
    @Args('payload') payload: AutomationUpdateRulesEngineMailboxByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
