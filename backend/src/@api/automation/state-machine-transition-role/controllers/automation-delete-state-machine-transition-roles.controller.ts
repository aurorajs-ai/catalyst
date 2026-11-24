/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRoleDto } from '@api/automation/state-machine-transition-role/index.js';
import { AutomationDeleteStateMachineTransitionRolesHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-roles/delete')
@Auth('automation.stateMachineTransitionRole.delete')
export class AutomationDeleteStateMachineTransitionRolesController {
  constructor(private readonly handler: AutomationDeleteStateMachineTransitionRolesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete state-machine-transition-roles in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [AutomationStateMachineTransitionRoleDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
