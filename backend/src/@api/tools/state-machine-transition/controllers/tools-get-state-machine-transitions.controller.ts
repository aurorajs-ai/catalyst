/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransitionDto } from '@api/tools/state-machine-transition/index.js';
import { ToolsGetStateMachineTransitionsHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition')
@Controller('tools/state-machine-transitions/get')
@Auth('tools.stateMachineTransition.get')
export class ToolsGetStateMachineTransitionsController {
  constructor(private readonly handler: ToolsGetStateMachineTransitionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get state-machine-transitions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsStateMachineTransitionDto],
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
