/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineStateDto } from '@api/tools/state-machine-state/index.js';
import { ToolsFindStateMachineStateHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-state')
@Controller('tools/state-machine-state/find')
@Auth('tools.stateMachineState.get')
export class ToolsFindStateMachineStateController {
  constructor(private readonly handler: ToolsFindStateMachineStateHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-state according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineStateDto,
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
