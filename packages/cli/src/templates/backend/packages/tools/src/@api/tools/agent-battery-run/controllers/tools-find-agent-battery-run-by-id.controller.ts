/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ToolsAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsFindAgentBatteryRunByIdHandler } from '@app/tools/agent-battery-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-run')
@Controller('tools/agent-battery-run/find')
@Auth('tools.agentBatteryRun.get')
export class ToolsFindAgentBatteryRunByIdController {
  constructor(private readonly handler: ToolsFindAgentBatteryRunByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-battery-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentBatteryRunDto,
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
