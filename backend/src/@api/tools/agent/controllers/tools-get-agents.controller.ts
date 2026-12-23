/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgentDto } from '@api/tools/agent/index.js';
import { ToolsGetAgentsHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent')
@Controller('tools/agents/get')
@Auth('tools.agent.get')
export class ToolsGetAgentsController {
  constructor(private readonly handler: ToolsGetAgentsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agents according to query' })
  @ApiOkResponse({ description: 'The records has been found successfully.', type: [ToolsAgentDto] })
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
