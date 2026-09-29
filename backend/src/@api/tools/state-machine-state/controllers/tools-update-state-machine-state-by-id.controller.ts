/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import {
  ToolsStateMachineStateDto,
  ToolsUpdateStateMachineStateByIdDto,
} from '@api/tools/state-machine-state/index.js';
import { ToolsUpdateStateMachineStateByIdHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-state')
@Controller('tools/state-machine-state/update')
@Auth('tools.stateMachineState.update')
export class ToolsUpdateStateMachineStateByIdController {
  constructor(private readonly handler: ToolsUpdateStateMachineStateByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-state by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineStateDto,
  })
  async main(
    @Body() payload: ToolsUpdateStateMachineStateByIdDto,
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
