/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgentDto } from '@api/tools/agent/index.js';
import { ToolsFindAgentHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent')
@Controller('tools/agent/find')
@Auth('tools.agent.get')
export class ToolsFindAgentController {
  constructor(private readonly handler: ToolsFindAgentHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent according to query' })
  @ApiOkResponse({ description: 'The record has been successfully created.', type: ToolsAgentDto })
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
