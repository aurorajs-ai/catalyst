/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCaseDto } from '@api/tools/agent-case/index.js';
import { ToolsDeleteAgentCaseByIdHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-case')
@Controller('tools/agent-case/delete')
@Auth('tools.agentCase.delete')
export class ToolsDeleteAgentCaseByIdController {
  constructor(private readonly handler: ToolsDeleteAgentCaseByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete agent-case by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
