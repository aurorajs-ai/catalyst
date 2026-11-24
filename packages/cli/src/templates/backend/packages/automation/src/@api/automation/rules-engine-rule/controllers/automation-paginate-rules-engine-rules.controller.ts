/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationPaginateRulesEngineRulesHandler } from '@app/automation/rules-engine-rule/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-rule')
@Controller('automation/rules-engine-rules/paginate')
@Auth('automation.rulesEngineRule.get')
export class AutomationPaginateRulesEngineRulesController {
  constructor(private readonly handler: AutomationPaginateRulesEngineRulesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate rules-engine-rules' })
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
