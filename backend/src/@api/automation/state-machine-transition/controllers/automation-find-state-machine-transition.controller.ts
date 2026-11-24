/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineTransitionDto } from '@api/automation/state-machine-transition/index.js';
import { AutomationFindStateMachineTransitionHandler } from '@app/automation/state-machine-transition/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-transition')
@Controller('automation/state-machine-transition/find')
@Auth('automation.stateMachineTransition.get')
export class AutomationFindStateMachineTransitionController {
  constructor(private readonly handler: AutomationFindStateMachineTransitionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-transition according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationStateMachineTransitionDto,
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
