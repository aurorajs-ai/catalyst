/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionFileDto } from '@api/tools/agent-version/index.js';
import { ToolsExportAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/export')
@Auth('tools.agentVersion.export')
export class ToolsExportAgentVersionController {
  constructor(private readonly handler: ToolsExportAgentVersionHandler) {}

  @Get(':id')
  @ApiOperation({ summary: 'export agent-version' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentVersionFileDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, { timezone });
  }
}
