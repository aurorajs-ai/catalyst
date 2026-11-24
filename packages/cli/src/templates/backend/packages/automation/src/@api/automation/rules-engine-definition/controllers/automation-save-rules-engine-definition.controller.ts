/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is AutomationSaveRulesEngineDefinitionDto and the operation returns the saved definition.
 *  - @Auth lists both definition permissions (any of them passes the guard); the handler requires the
 *    one of every part the payload changes (design D10), so @CurrentAccount() is forwarded to
 *    handlerMeta.currentAccount.
 */
import {
  AutomationRulesEngineDefinitionDto,
  AutomationSaveRulesEngineDefinitionDto,
} from '@api/automation/rules-engine-definition/index.js';
import { AutomationSaveRulesEngineDefinitionHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition')
@Controller('automation/rules-engine-definition/save')
@Auth('automation.rulesEngineDefinition.update', 'automation.rulesEngineDefinitionRow.update')
export class AutomationSaveRulesEngineDefinitionController {
  constructor(private readonly handler: AutomationSaveRulesEngineDefinitionHandler) {}

  @Post()
  @ApiOperation({ summary: 'save rules-engine-definition' })
  @ApiCreatedResponse({
    description: 'The definition has been saved, with its generated rules.',
    type: AutomationRulesEngineDefinitionDto,
  })
  async main(
    @Body() payload: AutomationSaveRulesEngineDefinitionDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
