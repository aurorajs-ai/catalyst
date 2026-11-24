/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransitionDto } from '@api/automation/state-machine-transition/index.js';
import { AutomationDeleteStateMachineTransitionByIdHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition')
@Controller('automation/state-machine-transition/delete')
@Auth('automation.stateMachineTransition.delete')
export class AutomationDeleteStateMachineTransitionByIdController {
  constructor(private readonly handler: AutomationDeleteStateMachineTransitionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: AutomationStateMachineTransitionDto,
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
