/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrectionDto } from '@api/tools/agent-correction/index.js';
import { ToolsGetAgentCorrectionsHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-correction')
@Controller('tools/agent-corrections/get')
@Auth('tools.agentCorrection.get')
export class ToolsGetAgentCorrectionsController {
  constructor(private readonly handler: ToolsGetAgentCorrectionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agent-corrections according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAgentCorrectionDto],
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
