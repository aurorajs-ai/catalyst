/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivationDto } from '@api/tools/agent-activation/index.js';
import { ToolsFindAgentActivationHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-activation')
@Controller('tools/agent-activation/find')
@Auth('tools.agentActivation.get')
export class ToolsFindAgentActivationController {
  constructor(private readonly handler: ToolsFindAgentActivationHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find agent-activation according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsAgentActivationDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
