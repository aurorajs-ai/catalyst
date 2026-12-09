/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is AutomationSaveRulesEngineDefinitionInput and the mutation returns the saved definition.
 *  - @Auth lists both definition permissions (any of them passes the guard); the handler requires the
 *    one of every part the payload changes (design D10), so @CurrentAccount() is forwarded to
 *    handlerMeta.currentAccount.
 */
import {
  AutomationRulesEngineDefinition,
  AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import { AutomationSaveRulesEngineDefinitionHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('automation.rulesEngineDefinition.update', 'automation.rulesEngineDefinitionRow.update')
export class AutomationSaveRulesEngineDefinitionResolver {
  constructor(private readonly handler: AutomationSaveRulesEngineDefinitionHandler) {}

  @Mutation('automationSaveRulesEngineDefinition')
  async main(
    @Args('payload') payload: AutomationSaveRulesEngineDefinitionInput,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
