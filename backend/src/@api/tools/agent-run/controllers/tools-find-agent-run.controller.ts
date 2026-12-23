/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRunDto } from '@api/tools/agent-run/index.js';
import { ToolsFindAgentRunHandler } from '@app/tools/agent-run/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-run')
@Controller('tools/agent-run/find')
@Auth('tools.agentRun.get')
export class ToolsFindAgentRunController {
  constructor(private readonly handler: ToolsFindAgentRunHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-run according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentRunDto,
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
