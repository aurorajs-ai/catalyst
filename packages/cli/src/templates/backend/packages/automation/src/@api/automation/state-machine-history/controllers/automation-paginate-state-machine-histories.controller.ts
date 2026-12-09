/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationPaginateStateMachineHistoriesHandler } from '@app/automation/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-history')
@Controller('automation/state-machine-histories/paginate')
@Auth('automation.stateMachineHistory.get')
export class AutomationPaginateStateMachineHistoriesController {
  constructor(private readonly handler: AutomationPaginateStateMachineHistoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate state-machine-histories' })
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
