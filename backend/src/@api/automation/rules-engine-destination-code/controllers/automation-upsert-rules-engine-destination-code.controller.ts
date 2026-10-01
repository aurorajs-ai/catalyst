/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeDto,
  AutomationUpdateRulesEngineDestinationCodeByIdDto,
} from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationUpsertRulesEngineDestinationCodeHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-code/upsert')
@Auth('automation.rulesEngineDestinationCode.upsert')
export class AutomationUpsertRulesEngineDestinationCodeController {
  constructor(private readonly handler: AutomationUpsertRulesEngineDestinationCodeHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert rules-engine-destination-code' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: AutomationRulesEngineDestinationCodeDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineDestinationCodeByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
