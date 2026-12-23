/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsFindAgentBatteryRunHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-run')
@Controller('tools/agent-battery-run/find')
@Auth('tools.agentBatteryRun.get')
export class ToolsFindAgentBatteryRunController {
  constructor(private readonly handler: ToolsFindAgentBatteryRunHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-battery-run according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentBatteryRunDto,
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
