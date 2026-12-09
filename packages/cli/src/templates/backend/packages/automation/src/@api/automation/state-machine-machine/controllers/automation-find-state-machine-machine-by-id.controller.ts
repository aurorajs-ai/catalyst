/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachineDto } from '@api/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineMachineByIdHandler } from '@app/automation/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-machine')
@Controller('automation/state-machine-machine/find')
@Auth('automation.stateMachineMachine.get')
export class AutomationFindStateMachineMachineByIdController {
  constructor(private readonly handler: AutomationFindStateMachineMachineByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-machine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationStateMachineMachineDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
