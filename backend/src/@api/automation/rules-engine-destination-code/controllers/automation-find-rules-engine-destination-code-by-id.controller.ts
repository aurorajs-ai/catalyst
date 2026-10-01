/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCodeDto } from '@api/automation/rules-engine-destination-code/index.js';
import { AutomationFindRulesEngineDestinationCodeByIdHandler } from '@app/automation/rules-engine-destination-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-destination-code')
@Controller('automation/rules-engine-destination-code/find')
@Auth('automation.rulesEngineDestinationCode.get')
export class AutomationFindRulesEngineDestinationCodeByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineDestinationCodeByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-destination-code by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDestinationCodeDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
