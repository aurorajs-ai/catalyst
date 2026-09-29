/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsStateMachineTransitionDto,
  ToolsUpdateStateMachineTransitionByIdDto,
} from '@api/tools/state-machine-transition/index.js';
import { ToolsUpdateStateMachineTransitionByIdHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition')
@Controller('tools/state-machine-transition/update')
@Auth('tools.stateMachineTransition.update')
export class ToolsUpdateStateMachineTransitionByIdController {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineTransitionDto,
  })
  async main(
    @Body() payload: ToolsUpdateStateMachineTransitionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
