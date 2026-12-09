/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationRulesEngineDefinitionColumnDto } from '@api/automation/rules-engine-definition-column/index.js';
import { AutomationFindRulesEngineDefinitionColumnByIdHandler } from '@app/automation/rules-engine-definition-column/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition-column')
@Controller('automation/rules-engine-definition-column/find')
@Auth('automation.rulesEngineDefinitionColumn.get')
export class AutomationFindRulesEngineDefinitionColumnByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionColumnByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-definition-column by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDefinitionColumnDto,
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
