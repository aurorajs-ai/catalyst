/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { AutomationStateMachineMachineDto } from '@api/automation/state-machine-machine/index.js';
import { AutomationFindStateMachineMachineHandler } from '@app/automation/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-machine')
@Controller('automation/state-machine-machine/find')
@Auth('automation.stateMachineMachine.get')
export class AutomationFindStateMachineMachineController {
  constructor(private readonly handler: AutomationFindStateMachineMachineHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-machine according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: AutomationStateMachineMachineDto,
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
