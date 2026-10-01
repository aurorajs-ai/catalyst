/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeDto,
  AutomationRulesEngineDestinationCodeDto,
} from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationCreateRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-codes/create')
@Auth('automation.rulesEngineDestinationCode.create')
export class AutomationCreateRulesEngineDestinationCodesController {
  constructor(private readonly handler: AutomationCreateRulesEngineDestinationCodesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create rules-engine-destination-codes in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [AutomationRulesEngineDestinationCodeDto],
  })
  @ApiBody({ type: [AutomationCreateRulesEngineDestinationCodeDto] })
  async main(
    @Body() payload: AutomationCreateRulesEngineDestinationCodeDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
