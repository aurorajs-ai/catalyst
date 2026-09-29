/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistoryDto } from '@api/tools/state-machine-history/index.js';
import { ToolsGetStateMachineHistoriesHandler } from '@app/tools/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-history')
@Controller('tools/state-machine-histories/get')
@Auth('tools.stateMachineHistory.get')
export class ToolsGetStateMachineHistoriesController {
  constructor(private readonly handler: ToolsGetStateMachineHistoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get state-machine-histories according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsStateMachineHistoryDto],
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
