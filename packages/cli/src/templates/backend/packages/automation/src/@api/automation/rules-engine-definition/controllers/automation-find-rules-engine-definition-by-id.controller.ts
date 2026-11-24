/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationFindRulesEngineDefinitionByIdHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition')
@Controller('automation/rules-engine-definition/find')
@Auth('automation.rulesEngineDefinition.get')
export class AutomationFindRulesEngineDefinitionByIdController {
  constructor(private readonly handler: AutomationFindRulesEngineDefinitionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-definition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationRulesEngineDefinitionDto,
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
