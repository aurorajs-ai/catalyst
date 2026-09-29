/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import {
  ToolsStateMachineMachineDto,
  ToolsUpdateStateMachineMachineByIdDto,
} from '@api/tools/state-machine-machine/index.js';
import { ToolsUpdateStateMachineMachineByIdHandler } from '@app/tools/state-machine-machine/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-machine')
@Controller('tools/state-machine-machine/update')
@Auth('tools.stateMachineMachine.update')
export class ToolsUpdateStateMachineMachineByIdController {
  constructor(private readonly handler: ToolsUpdateStateMachineMachineByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update state-machine-machine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ToolsStateMachineMachineDto,
  })
  async main(
    @Body() payload: ToolsUpdateStateMachineMachineByIdDto,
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
