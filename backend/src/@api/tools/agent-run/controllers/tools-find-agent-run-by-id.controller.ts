/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRunDto } from '@api/tools/agent-run/index.js';
import { ToolsFindAgentRunByIdHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-run')
@Controller('tools/agent-run/find')
@Auth('tools.agentRun.get')
export class ToolsFindAgentRunByIdController {
  constructor(private readonly handler: ToolsFindAgentRunByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentRunDto,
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
