/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachineDto } from '@api/tools/state-machine-machine/index.js';
import { ToolsGetStateMachineMachinesHandler } from '@app/tools/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-machine')
@Controller('tools/state-machine-machines/get')
@Auth('tools.stateMachineMachine.get')
export class ToolsGetStateMachineMachinesController {
  constructor(private readonly handler: ToolsGetStateMachineMachinesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get state-machine-machines according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ToolsStateMachineMachineDto],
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
