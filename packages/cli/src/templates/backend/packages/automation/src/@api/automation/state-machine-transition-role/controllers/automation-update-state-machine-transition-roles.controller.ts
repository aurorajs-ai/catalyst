/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRoleDto,
  AutomationUpdateStateMachineTransitionRolesDto,
} from '@api/automation/state-machine-transition-role/index.js';
import { AutomationUpdateStateMachineTransitionRolesHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-roles/update')
@Auth('automation.stateMachineTransitionRole.update')
export class AutomationUpdateStateMachineTransitionRolesController {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionRolesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition-roles' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineTransitionRoleDto,
  })
  async main(
    @Body('payload') payload: AutomationUpdateStateMachineTransitionRolesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
