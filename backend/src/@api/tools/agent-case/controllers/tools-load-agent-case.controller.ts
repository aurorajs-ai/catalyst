/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsUpdateAgentCaseByIdDto } from '@api/tools/agent-case/index.js';
import { ToolsLoadAgentCaseHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-case')
@Controller('tools/agent-case/load')
@Auth('tools.agentCase.load')
export class ToolsLoadAgentCaseController {
  constructor(private readonly handler: ToolsLoadAgentCaseHandler) {}

  @Post()
  @ApiOperation({ summary: 'load agent-case' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAgentCaseByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
