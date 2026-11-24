/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationRulesEngineDefinitionDto } from '@api/automation/rules-engine-definition/index.js';
import { AutomationGetRulesEngineDefinitionsHandler } from '@app/automation/rules-engine-definition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-definition')
@Controller('automation/rules-engine-definitions/get')
@Auth('automation.rulesEngineDefinition.get')
export class AutomationGetRulesEngineDefinitionsController {
  constructor(private readonly handler: AutomationGetRulesEngineDefinitionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get rules-engine-definitions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationRulesEngineDefinitionDto],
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
