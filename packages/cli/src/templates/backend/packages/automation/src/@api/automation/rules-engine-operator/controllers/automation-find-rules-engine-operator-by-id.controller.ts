/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperatorDto } from '@api/automation/rules-engine-operator/index.js';
import { AutomationFindRulesEngineOperatorByIdHandler } from '@app/automation/rules-engine-operator/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-operator')
@Controller('automation/rules-engine-operator/find')
@Auth('automation.rulesEngineOperator.get')
export class AutomationFindRulesEngineOperatorByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineOperatorByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-operator by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineOperatorDto,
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
