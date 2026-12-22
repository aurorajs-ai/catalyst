/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsDeleteDraftAgentVersionHandler } from '@app/tools/agent-version/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-version')
@Controller('tools/agent-version/delete-draft')
@Auth('tools.agentVersion.delete')
export class ToolsDeleteDraftAgentVersionController {
  constructor(private readonly handler: ToolsDeleteDraftAgentVersionHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'delete-draft agent-version' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, { timezone });
  }
}
