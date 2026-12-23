/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryResultDto } from '@api/tools/agent-battery-result/index.js';
import { ToolsFindAgentBatteryResultByIdHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-result')
@Controller('tools/agent-battery-result/find')
@Auth('tools.agentBatteryResult.get')
export class ToolsFindAgentBatteryResultByIdController {
  constructor(private readonly handler: ToolsFindAgentBatteryResultByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-battery-result by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentBatteryResultDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
