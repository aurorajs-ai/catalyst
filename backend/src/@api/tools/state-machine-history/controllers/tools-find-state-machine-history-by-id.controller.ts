/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineHistoryDto } from '@api/tools/state-machine-history/index.js';
import { ToolsFindStateMachineHistoryByIdHandler } from '@app/tools/state-machine-history/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] state-machine-history')
@Controller('tools/state-machine-history/find')
@Auth('tools.stateMachineHistory.get')
export class ToolsFindStateMachineHistoryByIdController {
  constructor(private readonly handler: ToolsFindStateMachineHistoryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find state-machine-history by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ToolsStateMachineHistoryDto,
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
