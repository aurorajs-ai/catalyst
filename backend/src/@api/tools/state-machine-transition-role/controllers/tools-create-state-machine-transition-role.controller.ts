/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsCreateStateMachineTransitionRoleDto,
  ToolsStateMachineTransitionRoleDto,
} from '@api/tools/state-machine-transition-role/index.js';
import { ToolsCreateStateMachineTransitionRoleHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-role/create')
@Auth('tools.stateMachineTransitionRole.create')
export class ToolsCreateStateMachineTransitionRoleController {
  constructor(private readonly handler: ToolsCreateStateMachineTransitionRoleHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-transition-role' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineTransitionRoleDto,
  })
  async main(
    @Body() payload: ToolsCreateStateMachineTransitionRoleDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
