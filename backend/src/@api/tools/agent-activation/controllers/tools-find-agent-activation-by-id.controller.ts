/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivationDto } from '@api/tools/agent-activation/index.js';
import { ToolsFindAgentActivationByIdHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-activation')
@Controller('tools/agent-activation/find')
@Auth('tools.agentActivation.get')
export class ToolsFindAgentActivationByIdController {
  constructor(private readonly handler: ToolsFindAgentActivationByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-activation by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentActivationDto,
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
