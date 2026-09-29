/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRoleDto } from '@api/tools/state-machine-transition-role/index.js';
import { ToolsDeleteStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-role/delete')
@Auth('tools.stateMachineTransitionRole.delete')
export class ToolsDeleteStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: ToolsDeleteStateMachineTransitionRoleByIdHandler) {}

  @Delete(':stateMachineTransitionId/:roleId')
  @ApiOperation({ summary: 'Delete state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsStateMachineTransitionRoleDto,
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
