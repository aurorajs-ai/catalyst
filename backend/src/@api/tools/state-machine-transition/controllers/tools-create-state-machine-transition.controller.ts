/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionDto,
  ToolsStateMachineTransitionDto,
} from '@api/tools/state-machine-transition/index.js';
import { ToolsCreateStateMachineTransitionHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition')
@Controller('tools/state-machine-transition/create')
@Auth('tools.stateMachineTransition.create')
export class ToolsCreateStateMachineTransitionController {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineTransitionDto,
  })
  async main(
    @Body() payload: ToolsCreateStateMachineTransitionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
