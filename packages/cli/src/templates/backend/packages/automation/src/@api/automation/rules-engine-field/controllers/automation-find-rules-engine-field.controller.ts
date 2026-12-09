/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationRulesEngineFieldDto } from '@api/automation/rules-engine-field/index.js';
import { AutomationFindRulesEngineFieldHandler } from '@app/automation/rules-engine-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-field')
@Controller('automation/rules-engine-field/find')
@Auth('automation.rulesEngineField.get')
export class AutomationFindRulesEngineFieldController {
  constructor(private readonly handler: AutomationFindRulesEngineFieldHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-field according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineFieldDto,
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
