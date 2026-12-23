/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResultDto } from '@api/tools/agent-battery-result/index.js';
import { ToolsFindAgentBatteryResultHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-result')
@Controller('tools/agent-battery-result/find')
@Auth('tools.agentBatteryResult.get')
export class ToolsFindAgentBatteryResultController {
  constructor(private readonly handler: ToolsFindAgentBatteryResultHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-battery-result according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentBatteryResultDto,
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
