/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsUpdateDraftAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsUpdateDraftAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/update-draft')
@Auth('tools.agentVersion.editDraft')
export class ToolsUpdateDraftAgentVersionController {
  constructor(private readonly handler: ToolsUpdateDraftAgentVersionHandler) {}

  @Put()
  @ApiOperation({ summary: 'update-draft agent-version' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateDraftAgentVersionDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, { timezone });
  }
}
