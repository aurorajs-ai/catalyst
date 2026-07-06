/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import {
  GapFinderAiTaskConfigDto,
  GapFinderUpdateAiTaskConfigByIdDto,
} from '@api/gap-finder/ai-task-config';
import { GapFinderUpdateAiTaskConfigByIdHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-config/update')
@Auth('gapFinder.aiTaskConfig.update')
export class GapFinderUpdateAiTaskConfigByIdController {
  constructor(private readonly handler: GapFinderUpdateAiTaskConfigByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ai-task-config by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAiTaskConfigDto,
  })
  async main(
    @Body() payload: GapFinderUpdateAiTaskConfigByIdDto,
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
