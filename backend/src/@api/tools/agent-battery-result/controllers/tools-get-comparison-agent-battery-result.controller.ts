/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryComparisonDto } from '@api/tools/agent-battery-result/index.js';
import { ToolsGetComparisonAgentBatteryResultHandler } from '@app/tools/agent-battery-result/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, HttpCode, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-battery-result')
@Controller('tools/agent-battery-result/get-comparison')
@Auth('tools.agentBatteryResult.get')
export class ToolsGetComparisonAgentBatteryResultController {
  constructor(private readonly handler: ToolsGetComparisonAgentBatteryResultHandler) {}

  @Get(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'get-comparison agent-battery-result' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentBatteryComparisonDto,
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
