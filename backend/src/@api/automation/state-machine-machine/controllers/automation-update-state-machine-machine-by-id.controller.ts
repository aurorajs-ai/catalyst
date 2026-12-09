/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import {
  AutomationStateMachineMachineDto,
  AutomationUpdateStateMachineMachineByIdDto,
} from '@api/automation/state-machine-machine/index.js';
import { AutomationUpdateStateMachineMachineByIdHandler } from '@app/automation/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-machine')
@Controller('automation/state-machine-machine/update')
@Auth('automation.stateMachineMachine.update')
export class AutomationUpdateStateMachineMachineByIdController {
  constructor(private readonly handler: AutomationUpdateStateMachineMachineByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-machine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineMachineDto,
  })
  async main(
    @Body() payload: AutomationUpdateStateMachineMachineByIdDto,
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
