/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajorDto } from '@api/tools/agent-major/index.js';
import { ToolsFindAgentMajorHandler } from '@app/tools/agent-major/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-major')
@Controller('tools/agent-major/find')
@Auth('tools.agentMajor.get')
export class ToolsFindAgentMajorController {
  constructor(private readonly handler: ToolsFindAgentMajorHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-major according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentMajorDto,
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
