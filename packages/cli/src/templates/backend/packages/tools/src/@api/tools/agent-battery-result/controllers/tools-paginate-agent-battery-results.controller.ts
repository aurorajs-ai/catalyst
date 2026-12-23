/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsPaginateAgentBatteryResultsHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-result')
@Controller('tools/agent-battery-results/paginate')
@Auth('tools.agentBatteryResult.get')
export class ToolsPaginateAgentBatteryResultsController {
  constructor(private readonly handler: ToolsPaginateAgentBatteryResultsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate agent-battery-results' })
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
