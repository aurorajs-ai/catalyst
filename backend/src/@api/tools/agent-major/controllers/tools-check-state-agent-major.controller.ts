/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsUpdateAgentMajorByIdDto } from '@api/tools/agent-major/index.js';
import { ToolsCheckStateAgentMajorHandler } from '@app/tools/agent-major/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-major')
@Controller('tools/agent-major/check-state')
@Auth('tools.agentMajor.checkState')
export class ToolsCheckStateAgentMajorController {
  constructor(private readonly handler: ToolsCheckStateAgentMajorHandler) {}

  @Post()
  @ApiOperation({ summary: 'check-state agent-major' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAgentMajorByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
