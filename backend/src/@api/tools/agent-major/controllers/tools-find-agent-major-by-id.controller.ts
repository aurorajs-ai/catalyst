/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajorDto } from '@api/tools/agent-major/index.js';
import { ToolsFindAgentMajorByIdHandler } from '@app/tools/agent-major/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-major')
@Controller('tools/agent-major/find')
@Auth('tools.agentMajor.get')
export class ToolsFindAgentMajorByIdController {
  constructor(private readonly handler: ToolsFindAgentMajorByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-major by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentMajorDto,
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
