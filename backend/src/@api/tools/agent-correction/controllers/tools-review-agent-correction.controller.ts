/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsUpdateAgentCorrectionByIdDto } from '@api/tools/agent-correction/index.js';
import { ToolsReviewAgentCorrectionHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[tools] agent-correction')
@Controller('tools/agent-correction/review')
@Auth('tools.agentCorrection.review')
export class ToolsReviewAgentCorrectionController {
  constructor(private readonly handler: ToolsReviewAgentCorrectionHandler) {}

  @Put()
  @ApiOperation({ summary: 'review agent-correction' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: ToolsUpdateAgentCorrectionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
