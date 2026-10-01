/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationCreateRulesEngineActionDto,
  AutomationRulesEngineActionDto,
} from '@api/automation/rules-engine-action/index.js';
import { AutomationCreateRulesEngineActionHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action')
@Controller('automation/rules-engine-action/create')
@Auth('automation.rulesEngineAction.create')
export class AutomationCreateRulesEngineActionController {
  constructor(private readonly handler: AutomationCreateRulesEngineActionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-action' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineActionDto,
  })
  async main(
    @Body() payload: AutomationCreateRulesEngineActionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
