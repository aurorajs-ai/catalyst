/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleDto,
  AutomationStateMachineTransitionRoleDto,
} from '@api/automation/state-machine-transition-role/index.js';
import { AutomationCreateStateMachineTransitionRoleHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-role/create')
@Auth('automation.stateMachineTransitionRole.create')
export class AutomationCreateStateMachineTransitionRoleController {
  constructor(private readonly handler: AutomationCreateStateMachineTransitionRoleHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition-role' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: AutomationStateMachineTransitionRoleDto,
  })
  async main(
    @Body() payload: AutomationCreateStateMachineTransitionRoleDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
