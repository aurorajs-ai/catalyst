/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsPaginateStateMachineHistoriesHandler } from '@app/tools/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-history')
@Controller('tools/state-machine-histories/paginate')
@Auth('tools.stateMachineHistory.get')
export class ToolsPaginateStateMachineHistoriesController {
  constructor(private readonly handler: ToolsPaginateStateMachineHistoriesHandler) {}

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
