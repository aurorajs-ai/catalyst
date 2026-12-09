/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineActionDto } from '@api/automation/rules-engine-action/index.js';
import { AutomationFindRulesEngineActionByIdHandler } from '@app/automation/rules-engine-action/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action')
@Controller('automation/rules-engine-action/find')
@Auth('automation.rulesEngineAction.get')
export class AutomationFindRulesEngineActionByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineActionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-action by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineActionDto,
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
