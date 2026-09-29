/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransitionDto } from '@api/tools/state-machine-transition/index.js';
import { ToolsFindStateMachineTransitionByIdHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition')
@Controller('tools/state-machine-transition/find')
@Auth('tools.stateMachineTransition.get')
export class ToolsFindStateMachineTransitionByIdController {
  constructor(private readonly handler: ToolsFindStateMachineTransitionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineTransitionDto,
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
