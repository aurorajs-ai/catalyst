/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgentUsageFiguresDto } from '@api/tools/agent/index.js';
import { ToolsGetUsageAgentHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, HttpCode, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent')
@Controller('tools/agent/get-usage')
@Auth('tools.agent.get')
export class ToolsGetUsageAgentController {
  constructor(private readonly handler: ToolsGetUsageAgentHandler) {}

  @Get(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'get-usage agent' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentUsageFiguresDto,
  })
  async main(
    @Param('id') id: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, from, to, constraint, {
      timezone,
    });
  }
}
