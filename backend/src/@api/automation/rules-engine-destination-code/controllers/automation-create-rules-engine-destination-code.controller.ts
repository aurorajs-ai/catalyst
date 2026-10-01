/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeDto,
  AutomationRulesEngineDestinationCodeDto,
} from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationCreateRulesEngineDestinationCodeHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-code/create')
@Auth('automation.rulesEngineDestinationCode.create')
export class AutomationCreateRulesEngineDestinationCodeController {
  constructor(private readonly handler: AutomationCreateRulesEngineDestinationCodeHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-destination-code' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineDestinationCodeDto,
  })
  async main(
    @Body() payload: AutomationCreateRulesEngineDestinationCodeDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
