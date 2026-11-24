/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionRoleDto } from '@api/automation/state-machine-transition-role/index.js';
import { AutomationGetStateMachineTransitionRolesHandler } from '@app/automation/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition-role')
@Controller('automation/state-machine-transition-roles/get')
@Auth('automation.stateMachineTransitionRole.get')
export class AutomationGetStateMachineTransitionRolesController {
  constructor(private readonly handler: AutomationGetStateMachineTransitionRolesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get state-machine-transition-roles according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AutomationStateMachineTransitionRoleDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
