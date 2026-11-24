/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationCreateStateMachineStateDto,
  AutomationStateMachineStateDto,
} from '@api/automation/state-machine-state/index.js';
import { AutomationCreateStateMachineStateHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-state')
@Controller('automation/state-machine-state/create')
@Auth('automation.stateMachineState.create')
export class AutomationCreateStateMachineStateController {
  constructor(private readonly handler: AutomationCreateStateMachineStateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-state' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationStateMachineStateDto,
  })
  async main(
    @Body() payload: AutomationCreateStateMachineStateDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
