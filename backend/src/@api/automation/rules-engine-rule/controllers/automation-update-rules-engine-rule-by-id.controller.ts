/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import {
  AutomationRulesEngineRuleDto,
  AutomationUpdateRulesEngineRuleByIdDto,
} from '@api/automation/rules-engine-rule/index.js';
import { AutomationUpdateRulesEngineRuleByIdHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-rule')
@Controller('automation/rules-engine-rule/update')
@Auth('automation.rulesEngineRule.update')
export class AutomationUpdateRulesEngineRuleByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineRuleByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-rule by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineRuleDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineRuleByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
