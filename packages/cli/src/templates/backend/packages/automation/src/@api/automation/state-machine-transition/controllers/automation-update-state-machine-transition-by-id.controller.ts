/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import {
  AutomationStateMachineTransitionDto,
  AutomationUpdateStateMachineTransitionByIdDto,
} from '@api/automation/state-machine-transition/index.js';
import { AutomationUpdateStateMachineTransitionByIdHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition')
@Controller('automation/state-machine-transition/update')
@Auth('automation.stateMachineTransition.update')
export class AutomationUpdateStateMachineTransitionByIdController {
  constructor(private readonly handler: AutomationUpdateStateMachineTransitionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: AutomationStateMachineTransitionDto,
  })
  async main(
    @Body() payload: AutomationUpdateStateMachineTransitionByIdDto,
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
