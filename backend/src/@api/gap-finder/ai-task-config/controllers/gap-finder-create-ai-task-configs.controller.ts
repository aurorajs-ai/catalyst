/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import {
  GapFinderAiTaskConfigDto,
  GapFinderCreateAiTaskConfigDto,
} from '@api/gap-finder/ai-task-config';
import { GapFinderCreateAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-configs/create')
@Auth('gapFinder.aiTaskConfig.create')
export class GapFinderCreateAiTaskConfigsController {
  constructor(private readonly handler: GapFinderCreateAiTaskConfigsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ai-task-configs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderAiTaskConfigDto],
  })
  @ApiBody({ type: [GapFinderCreateAiTaskConfigDto] })
  async main(
    @Body() payload: GapFinderCreateAiTaskConfigDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
