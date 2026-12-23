/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsPaginateAgentCorrectionsHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-correction')
@Controller('tools/agent-corrections/paginate')
@Auth('tools.agentCorrection.get')
export class ToolsPaginateAgentCorrectionsController {
  constructor(private readonly handler: ToolsPaginateAgentCorrectionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate agent-corrections' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
