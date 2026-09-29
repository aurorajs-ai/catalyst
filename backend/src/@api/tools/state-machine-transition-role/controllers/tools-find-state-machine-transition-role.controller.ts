/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { ToolsStateMachineTransitionRoleDto } from '@api/tools/state-machine-transition-role/index.js';
import { ToolsFindStateMachineTransitionRoleHandler } from '@app/tools/state-machine-transition-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition-role')
@Controller('tools/state-machine-transition-role/find')
@Auth('tools.stateMachineTransitionRole.get')
export class ToolsFindStateMachineTransitionRoleController {
  constructor(private readonly handler: ToolsFindStateMachineTransitionRoleHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition-role according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineTransitionRoleDto,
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
