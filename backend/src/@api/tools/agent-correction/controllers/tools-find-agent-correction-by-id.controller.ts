/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrectionDto } from '@api/tools/agent-correction/index.js';
import { ToolsFindAgentCorrectionByIdHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-correction')
@Controller('tools/agent-correction/find')
@Auth('tools.agentCorrection.get')
export class ToolsFindAgentCorrectionByIdController {
  constructor(private readonly handler: ToolsFindAgentCorrectionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-correction by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentCorrectionDto,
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
