/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationCreateStateMachineTransitionRoleDto,
  AutomationStateMachineTransitionRoleDto,
} from '@api/automation/state-machine-transition-role/index.js';
import { AutomationCreateStateMachineTransitionRolesHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-roles/create')
@Auth('automation.stateMachineTransitionRole.create')
export class AutomationCreateStateMachineTransitionRolesController {
  constructor(private readonly handler: AutomationCreateStateMachineTransitionRolesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition-roles in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [AutomationStateMachineTransitionRoleDto],
  })
  @ApiBody({ type: [AutomationCreateStateMachineTransitionRoleDto] })
  async main(
    @Body() payload: AutomationCreateStateMachineTransitionRoleDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
