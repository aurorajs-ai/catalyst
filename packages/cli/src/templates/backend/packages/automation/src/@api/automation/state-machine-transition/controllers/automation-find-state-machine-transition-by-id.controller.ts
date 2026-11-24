/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransitionDto } from '@api/automation/state-machine-transition/index.js';
import { AutomationFindStateMachineTransitionByIdHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition')
@Controller('automation/state-machine-transition/find')
@Auth('automation.stateMachineTransition.get')
export class AutomationFindStateMachineTransitionByIdController {
  constructor(private readonly handler: AutomationFindStateMachineTransitionByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationStateMachineTransitionDto,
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
