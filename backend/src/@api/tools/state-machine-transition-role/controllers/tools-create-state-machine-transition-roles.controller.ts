/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleDto,
  ToolsStateMachineTransitionRoleDto,
} from '@api/tools/state-machine-transition-role/index.js';
import { ToolsCreateStateMachineTransitionRolesHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-roles/create')
@Auth('tools.stateMachineTransitionRole.create')
export class ToolsCreateStateMachineTransitionRolesController {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionRolesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition-roles in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ToolsStateMachineTransitionRoleDto],
  })
  @ApiBody({ type: [ToolsCreateStateMachineTransitionRoleDto] })
  async main(
    @Body() payload: ToolsCreateStateMachineTransitionRoleDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
