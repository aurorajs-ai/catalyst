/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineHistoryDto } from '@api/automation/state-machine-history/index.js';
import { AutomationFindStateMachineHistoryByIdHandler } from '@app/automation/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[automation] state-machine-history')
@Controller('automation/state-machine-history/find')
@Auth('automation.stateMachineHistory.get')
export class AutomationFindStateMachineHistoryByIdController {
  constructor(private readonly handler: AutomationFindStateMachineHistoryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-history by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: AutomationStateMachineHistoryDto,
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
