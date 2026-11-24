/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRoleDto } from '@api/automation/state-machine-transition-role/index.js';
import { AutomationFindStateMachineTransitionRoleByIdHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-role/find')
@Auth('automation.stateMachineTransitionRole.get')
export class AutomationFindStateMachineTransitionRoleByIdController {
  constructor(private readonly handler: AutomationFindStateMachineTransitionRoleByIdHandler) {}

  @Post(':stateMachineTransitionId/:roleId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition-role by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationStateMachineTransitionRoleDto,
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
