/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationRulesEngineDefinitionCellDto } from '@api/automation/rules-engine-definition-cell/index.js';
import { AutomationFindRulesEngineDefinitionCellHandler } from '@app/automation/rules-engine-definition-cell/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-cell')
@Controller('automation/rules-engine-definition-cell/find')
@Auth('automation.rulesEngineDefinitionCell.get')
export class AutomationFindRulesEngineDefinitionCellController {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionCellHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-definition-cell according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineDefinitionCellDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
