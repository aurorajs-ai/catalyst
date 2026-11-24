/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineConditionDto } from '@api/automation/rules-engine-condition/index.js';
import { AutomationGetRulesEngineConditionsHandler } from '@app/automation/rules-engine-condition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-condition')
@Controller('automation/rules-engine-conditions/get')
@Auth('automation.rulesEngineCondition.get')
export class AutomationGetRulesEngineConditionsController {
  constructor(private readonly handler: AutomationGetRulesEngineConditionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get rules-engine-conditions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationRulesEngineConditionDto],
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
