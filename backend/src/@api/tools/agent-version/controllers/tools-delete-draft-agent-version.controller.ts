/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsUpdateAgentVersionByIdDto } from '@api/tools/agent-version/index.js';
import { ToolsDeleteDraftAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/delete-draft')
@Auth('tools.agentVersion.delete')
export class ToolsDeleteDraftAgentVersionController {
  constructor(private readonly handler: ToolsDeleteDraftAgentVersionHandler) {}

  @Delete()
  @ApiOperation({ summary: 'delete-draft agent-version' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAgentVersionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
