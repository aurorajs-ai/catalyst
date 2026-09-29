/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRoleDto } from '@api/tools/state-machine-transition-role/index.js';
import { ToolsFindStateMachineTransitionRoleByIdHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-role/find')
@Auth('tools.stateMachineTransitionRole.get')
export class ToolsFindStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: ToolsFindStateMachineTransitionRoleByIdHandler) {}

  @Post(':stateMachineTransitionId/:roleId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineTransitionRoleDto,
  })
  async main(
    @Param('stateMachineTransitionId') stateMachineTransitionId: string,
    @Param('roleId') roleId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(stateMachineTransitionId, roleId, constraint, {
      timezone,
    });
  }
}
