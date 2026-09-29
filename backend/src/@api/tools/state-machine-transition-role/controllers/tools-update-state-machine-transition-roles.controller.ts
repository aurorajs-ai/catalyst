/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRoleDto,
  ToolsUpdateStateMachineTransitionRolesDto,
} from '@api/tools/state-machine-transition-role/index.js';
import { ToolsUpdateStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-roles/update')
@Auth('tools.stateMachineTransitionRole.update')
export class ToolsUpdateStateMachineTransitionRolesController {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionRolesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition-roles' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineTransitionRoleDto,
  })
  async main(
    @Body('payload') payload: ToolsUpdateStateMachineTransitionRolesDto,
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
