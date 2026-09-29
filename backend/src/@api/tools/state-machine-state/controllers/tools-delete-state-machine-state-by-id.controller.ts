/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineStateDto } from '@api/tools/state-machine-state/index.js';
import { ToolsDeleteStateMachineStateByIdHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-state')
@Controller('tools/state-machine-state/delete')
@Auth('tools.stateMachineState.delete')
export class ToolsDeleteStateMachineStateByIdController {
  constructor(private readonly handler: ToolsDeleteStateMachineStateByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete state-machine-state by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ToolsStateMachineStateDto,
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
