/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ToolsAgentCaseDto } from '@api/tools/agent-case/index.js';
import { ToolsGetAgentCasesHandler } from '@app/tools/agent-case/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-case')
@Controller('tools/agent-cases/get')
@Auth('tools.agentCase.get')
export class ToolsGetAgentCasesController {
  constructor(private readonly handler: ToolsGetAgentCasesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get agent-cases according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsAgentCaseDto],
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
