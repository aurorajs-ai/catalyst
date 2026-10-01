/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeDto,
  AutomationUpdateRulesEngineDestinationCodesDto,
} from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationUpdateRulesEngineDestinationCodesHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-codes/update')
@Auth('automation.rulesEngineDestinationCode.update')
export class AutomationUpdateRulesEngineDestinationCodesController {
  constructor(private readonly handler: AutomationUpdateRulesEngineDestinationCodesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update rules-engine-destination-codes' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationRulesEngineDestinationCodeDto,
  })
  async main(
    @Body('payload') payload: AutomationUpdateRulesEngineDestinationCodesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
