/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResultDto } from '@api/tools/agent-battery-result/index.js';
import { ToolsGetAgentBatteryResultsHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-result')
@Controller('tools/agent-battery-results/get')
@Auth('tools.agentBatteryResult.get')
export class ToolsGetAgentBatteryResultsController {
  constructor(private readonly handler: ToolsGetAgentBatteryResultsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agent-battery-results according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAgentBatteryResultDto],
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
