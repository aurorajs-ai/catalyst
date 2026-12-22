/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import {
  ToolsAgentVersionDto,
  ToolsImportAgentVersionDto,
} from '@api/tools/agent-version/index.js';
import { ToolsImportAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/import')
@Auth('tools.agentVersion.import')
export class ToolsImportAgentVersionController {
  constructor(private readonly handler: ToolsImportAgentVersionHandler) {}

  @Post()
  @ApiOperation({ summary: 'import agent-version' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentVersionDto,
  })
  async main(@Body() payload: ToolsImportAgentVersionDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, { timezone });
  }
}
