/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransitionDto } from '@api/tools/state-machine-transition/index.js';
import { ToolsDeleteStateMachineTransitionByIdHandler } from '@app/tools/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-transition')
@Controller('tools/state-machine-transition/delete')
@Auth('tools.stateMachineTransition.delete')
export class ToolsDeleteStateMachineTransitionByIdController {
  constructor(private readonly handler: ToolsDeleteStateMachineTransitionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsStateMachineTransitionDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
