/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionDto } from '@api/tools/agent-version/index.js';
import { ToolsExportAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/export')
@Auth('tools.agentVersion.export')
export class ToolsExportAgentVersionController {
  constructor(private readonly handler: ToolsExportAgentVersionHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'export agent-version' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: ToolsAgentVersionDto,
  })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
