/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  AutomationStateMachineTransitionRoleDto,
  AutomationUpdateStateMachineTransitionRoleByIdDto,
} from '@api/automation/state-machine-transition-role/index.js';
import { AutomationUpdateStateMachineTransitionRoleByIdHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-role/update')
@Auth('automation.stateMachineTransitionRole.update')
export class AutomationUpdateStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionRoleByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineTransitionRoleDto,
  })
  async main(
    @Body() payload: AutomationUpdateStateMachineTransitionRoleByIdDto,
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
