/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCellDto } from '@api/automation/rules-engine-definition-cell/index.js';
import { AutomationFindRulesEngineDefinitionCellByIdHandler } from '@app/automation/rules-engine-definition-cell/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-cell')
@Controller('automation/rules-engine-definition-cell/find')
@Auth('automation.rulesEngineDefinitionCell.get')
export class AutomationFindRulesEngineDefinitionCellByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionCellByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-definition-cell by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDefinitionCellDto,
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
