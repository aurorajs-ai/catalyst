/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { AutomationStateMachineStateDto } from '@api/automation/state-machine-state/index.js';
import { AutomationDeleteStateMachineStateByIdHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-state')
@Controller('automation/state-machine-state/delete')
@Auth('automation.stateMachineState.delete')
export class AutomationDeleteStateMachineStateByIdController {
  constructor(private readonly handler: AutomationDeleteStateMachineStateByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete state-machine-state by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationStateMachineStateDto,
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
