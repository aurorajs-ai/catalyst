/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCaseDto } from '@api/tools/agent-case/index.js';
import { ToolsFindAgentCaseByIdHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-case')
@Controller('tools/agent-case/find')
@Auth('tools.agentCase.get')
export class ToolsFindAgentCaseByIdController {
  constructor(private readonly handler: ToolsFindAgentCaseByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-case by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsAgentCaseDto,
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
