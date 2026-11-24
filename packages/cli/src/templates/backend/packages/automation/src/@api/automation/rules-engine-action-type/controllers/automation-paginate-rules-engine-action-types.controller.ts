/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationPaginateRulesEngineActionTypesHandler } from '@app/automation/rules-engine-action-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] rules-engine-action-type')
@Controller('automation/rules-engine-action-types/paginate')
@Auth('automation.rulesEngineActionType.get')
export class AutomationPaginateRulesEngineActionTypesController {
  constructor(private readonly handler: AutomationPaginateRulesEngineActionTypesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate rules-engine-action-types' })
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
