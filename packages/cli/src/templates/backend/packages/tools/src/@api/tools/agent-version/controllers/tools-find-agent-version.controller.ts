/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsFindAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/find')
@Auth('tools.agentVersion.get')
export class ToolsFindAgentVersionController {
  constructor(private readonly handler: ToolsFindAgentVersionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-version according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentVersionDto,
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
