/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivationDto } from '@api/tools/agent-activation/index.js';
import { ToolsGetAgentActivationsHandler } from '@app/tools/agent-activation/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-activation')
@Controller('tools/agent-activations/get')
@Auth('tools.agentActivation.get')
export class ToolsGetAgentActivationsController {
  constructor(private readonly handler: ToolsGetAgentActivationsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agent-activations according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAgentActivationDto],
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
