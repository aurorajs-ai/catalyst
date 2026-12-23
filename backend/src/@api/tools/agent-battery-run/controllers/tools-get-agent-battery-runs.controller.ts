/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsGetAgentBatteryRunsHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-run')
@Controller('tools/agent-battery-runs/get')
@Auth('tools.agentBatteryRun.get')
export class ToolsGetAgentBatteryRunsController {
  constructor(private readonly handler: ToolsGetAgentBatteryRunsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agent-battery-runs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAgentBatteryRunDto],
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
