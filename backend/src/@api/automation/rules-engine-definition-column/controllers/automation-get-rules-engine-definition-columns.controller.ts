/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumnDto } from '@api/automation/rules-engine-definition-column/index.js';
import { AutomationGetRulesEngineDefinitionColumnsHandler } from '@app/automation/rules-engine-definition-column/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-column')
@Controller('automation/rules-engine-definition-columns/get')
@Auth('automation.rulesEngineDefinitionColumn.get')
export class AutomationGetRulesEngineDefinitionColumnsController {
  constructor(private readonly handler: AutomationGetRulesEngineDefinitionColumnsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get rules-engine-definition-columns according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationRulesEngineDefinitionColumnDto],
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
