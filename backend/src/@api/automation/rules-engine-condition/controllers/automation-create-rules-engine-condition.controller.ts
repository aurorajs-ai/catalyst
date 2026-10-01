/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import {
  AutomationCreateRulesEngineConditionDto,
  AutomationRulesEngineConditionDto,
} from '@api/automation/rules-engine-condition/index.js';
import { AutomationCreateRulesEngineConditionHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-condition')
@Controller('automation/rules-engine-condition/create')
@Auth('automation.rulesEngineCondition.create')
export class AutomationCreateRulesEngineConditionController {
  constructor(private readonly handler: AutomationCreateRulesEngineConditionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-condition' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineConditionDto,
  })
  async main(
    @Body() payload: AutomationCreateRulesEngineConditionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
