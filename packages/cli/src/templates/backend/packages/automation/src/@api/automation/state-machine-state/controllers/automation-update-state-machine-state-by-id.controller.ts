/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import {
  AutomationStateMachineStateDto,
  AutomationUpdateStateMachineStateByIdDto,
} from '@api/automation/state-machine-state/index.js';
import { AutomationUpdateStateMachineStateByIdHandler } from '@app/automation/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-state')
@Controller('automation/state-machine-state/update')
@Auth('automation.stateMachineState.update')
export class AutomationUpdateStateMachineStateByIdController {
  constructor(private readonly handler: AutomationUpdateStateMachineStateByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-state by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineStateDto,
  })
  async main(
    @Body() payload: AutomationUpdateStateMachineStateByIdDto,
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
