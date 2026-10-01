/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeDto,
  AutomationUpdateRulesEngineDestinationCodeByIdDto,
} from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationUpdateRulesEngineDestinationCodeByIdHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-code/update')
@Auth('automation.rulesEngineDestinationCode.update')
export class AutomationUpdateRulesEngineDestinationCodeByIdController {
  constructor(private readonly handler: AutomationUpdateRulesEngineDestinationCodeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-destination-code by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineDestinationCodeDto,
  })
  async main(
    @Body() payload: AutomationUpdateRulesEngineDestinationCodeByIdDto,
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
