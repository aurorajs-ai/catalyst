/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import {
  AutomationCreateRulesEngineRuleDto,
  AutomationRulesEngineRuleDto,
} from '@api/automation/rules-engine-rule/index.js';
import { AutomationCreateRulesEngineRuleHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-rule')
@Controller('automation/rules-engine-rule/create')
@Auth('automation.rulesEngineRule.create')
export class AutomationCreateRulesEngineRuleController {
  constructor(private readonly handler: AutomationCreateRulesEngineRuleHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-rule' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineRuleDto,
  })
  async main(
    @Body() payload: AutomationCreateRulesEngineRuleDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
