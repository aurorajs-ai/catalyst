/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionDto,
  AutomationStateMachineTransitionDto,
} from '@api/automation/state-machine-transition/index.js';
import { AutomationCreateStateMachineTransitionHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition')
@Controller('automation/state-machine-transition/create')
@Auth('automation.stateMachineTransition.create')
export class AutomationCreateStateMachineTransitionController {
  constructor(private readonly handler: AutomationCreateStateMachineTransitionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationStateMachineTransitionDto,
  })
  async main(
    @Body() payload: AutomationCreateStateMachineTransitionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
