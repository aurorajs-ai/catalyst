/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationPaginateRulesEngineDefinitionCellsHandler } from '@app/automation/rules-engine-definition-cell/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-cell')
@Controller('automation/rules-engine-definition-cells/paginate')
@Auth('automation.rulesEngineDefinitionCell.get')
export class AutomationPaginateRulesEngineDefinitionCellsController {
  constructor(private readonly handler: AutomationPaginateRulesEngineDefinitionCellsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate rules-engine-definition-cells' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
