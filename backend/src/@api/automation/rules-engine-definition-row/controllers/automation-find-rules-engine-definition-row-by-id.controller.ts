/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationRulesEngineDefinitionRowDto } from '@api/automation/rules-engine-definition-row/index.js';
import { AutomationFindRulesEngineDefinitionRowByIdHandler } from '@app/automation/rules-engine-definition-row/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-row')
@Controller('automation/rules-engine-definition-row/find')
@Auth('automation.rulesEngineDefinitionRow.get')
export class AutomationFindRulesEngineDefinitionRowByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionRowByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-definition-row by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDefinitionRowDto,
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
