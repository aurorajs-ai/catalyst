/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRoleDto } from '@api/automation/state-machine-transition-role/index.js';
import { AutomationDeleteStateMachineTransitionRoleByIdHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-role/delete')
@Auth('automation.stateMachineTransitionRole.delete')
export class AutomationDeleteStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: AutomationDeleteStateMachineTransitionRoleByIdHandler) {}

  @Delete(':stateMachineTransitionId/:roleId')
  @ApiOperation({ summary: 'Delete state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationStateMachineTransitionRoleDto,
  })
  async main(
    @Param('stateMachineTransitionId') stateMachineTransitionId: string,
    @Param('roleId') roleId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(stateMachineTransitionId, roleId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
