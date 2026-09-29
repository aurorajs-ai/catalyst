/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRoleDto } from '@api/tools/state-machine-transition-role/index.js';
import { ToolsDeleteStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-roles/delete')
@Auth('tools.stateMachineTransitionRole.delete')
export class ToolsDeleteStateMachineTransitionRolesController {
  constructor(private readonly handler: ToolsDeleteStateMachineTransitionRolesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete state-machine-transition-roles in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ToolsStateMachineTransitionRoleDto],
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
