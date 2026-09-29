/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineStateDto } from '@api/tools/state-machine-state/index.js';
import { ToolsFindStateMachineStateByIdHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-state')
@Controller('tools/state-machine-state/find')
@Auth('tools.stateMachineState.get')
export class ToolsFindStateMachineStateByIdController {
  constructor(private readonly handler: ToolsFindStateMachineStateByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-state by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineStateDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
