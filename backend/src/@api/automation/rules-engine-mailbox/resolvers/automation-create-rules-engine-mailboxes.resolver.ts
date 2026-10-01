/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationCreateRulesEngineMailboxInput } from '@api/graphql.js';
import { AutomationCreateRulesEngineMailboxesHandler } from '@app/automation/rules-engine-mailbox/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineMailbox.create')
export class AutomationCreateRulesEngineMailboxesResolver {
  constructor(private readonly handler: AutomationCreateRulesEngineMailboxesHandler) {}

  @Mutation('automationCreateRulesEngineMailboxes')
  async main(
    @Args('payload') payload: AutomationCreateRulesEngineMailboxInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
