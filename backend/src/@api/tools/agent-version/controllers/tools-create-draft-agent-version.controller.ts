/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsAgentVersionDto,
  ToolsCreateDraftAgentVersionDto,
} from '@api/tools/agent-version/index.js';
import { ToolsCreateDraftAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/create-draft')
@Auth('tools.agentVersion.editDraft')
export class ToolsCreateDraftAgentVersionController {
  constructor(private readonly handler: ToolsCreateDraftAgentVersionHandler) {}

  @Post()
  @ApiOperation({ summary: 'create-draft agent-version' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentVersionDto,
  })
  async main(
    @Body() payload: ToolsCreateDraftAgentVersionDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, { timezone });
  }
}
