/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import {
  GapFinderAiTaskConfigDto,
  GapFinderCreateAiTaskConfigDto,
} from '@api/gap-finder/ai-task-config';
import { GapFinderCreateAiTaskConfigHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-config/create')
@Auth('gapFinder.aiTaskConfig.create')
export class GapFinderCreateAiTaskConfigController {
  constructor(private readonly handler: GapFinderCreateAiTaskConfigHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ai-task-config' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAiTaskConfigDto,
  })
  async main(
    @Body() payload: GapFinderCreateAiTaskConfigDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
