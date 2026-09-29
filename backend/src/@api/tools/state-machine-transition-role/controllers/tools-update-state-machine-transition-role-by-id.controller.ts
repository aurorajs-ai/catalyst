/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import {
  ToolsStateMachineTransitionRoleDto,
  ToolsUpdateStateMachineTransitionRoleByIdDto,
} from '@api/tools/state-machine-transition-role/index.js';
import { ToolsUpdateStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-role/update')
@Auth('tools.stateMachineTransitionRole.update')
export class ToolsUpdateStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: ToolsUpdateStateMachineTransitionRoleByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineTransitionRoleDto,
  })
  async main(
    @Body() payload: ToolsUpdateStateMachineTransitionRoleByIdDto,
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
