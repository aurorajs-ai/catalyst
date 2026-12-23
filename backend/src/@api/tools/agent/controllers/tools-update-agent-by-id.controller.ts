/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ToolsAgentDto, ToolsUpdateAgentByIdDto } from '@api/tools/agent/index.js';
import { ToolsUpdateAgentByIdHandler } from '@app/tools/agent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent')
@Controller('tools/agent/update')
@Auth('tools.agent.update')
export class ToolsUpdateAgentByIdController {
  constructor(private readonly handler: ToolsUpdateAgentByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update agent by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: ToolsAgentDto })
  async main(
    @Body() payload: ToolsUpdateAgentByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
