/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachineDto } from '@api/tools/state-machine-machine/index.js';
import { ToolsFindStateMachineMachineByIdHandler } from '@app/tools/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-machine')
@Controller('tools/state-machine-machine/find')
@Auth('tools.stateMachineMachine.get')
export class ToolsFindStateMachineMachineByIdController {
  constructor(private readonly handler: ToolsFindStateMachineMachineByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-machine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineMachineDto,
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
