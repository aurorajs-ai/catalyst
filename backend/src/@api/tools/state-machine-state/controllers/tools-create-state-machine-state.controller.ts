/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import {
  ToolsCreateStateMachineStateDto,
  ToolsStateMachineStateDto,
} from '@api/tools/state-machine-state/index.js';
import { ToolsCreateStateMachineStateHandler } from '@app/tools/state-machine-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-state')
@Controller('tools/state-machine-state/create')
@Auth('tools.stateMachineState.create')
export class ToolsCreateStateMachineStateController {
  constructor(private readonly handler: ToolsCreateStateMachineStateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create state-machine-state' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ToolsStateMachineStateDto,
  })
  async main(
    @Body() payload: ToolsCreateStateMachineStateDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
