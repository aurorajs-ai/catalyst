/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsPaginateAgentRunsHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-run')
@Controller('tools/agent-runs/paginate')
@Auth('tools.agentRun.get')
export class ToolsPaginateAgentRunsController {
  constructor(private readonly handler: ToolsPaginateAgentRunsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate agent-runs' })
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
