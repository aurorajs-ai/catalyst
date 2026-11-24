/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRuleDto } from '@api/automation/rules-engine-rule/index.js';
import { AutomationFindRulesEngineRuleHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-rule')
@Controller('automation/rules-engine-rule/find')
@Auth('automation.rulesEngineRule.get')
export class AutomationFindRulesEngineRuleController {
  constructor(private readonly handler: AutomationFindRulesEngineRuleHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find rules-engine-rule according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationRulesEngineRuleDto,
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
