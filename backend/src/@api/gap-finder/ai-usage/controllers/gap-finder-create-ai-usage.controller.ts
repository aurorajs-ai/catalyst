/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto, GapFinderCreateAiUsageDto } from '@api/gap-finder/ai-usage';
import { GapFinderCreateAiUsageHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usage/create')
@Auth('gapFinder.aiUsage.create')
export class GapFinderCreateAiUsageController {
  constructor(private readonly handler: GapFinderCreateAiUsageHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ai-usage' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAiUsageDto,
  })
  async main(
    @Body() payload: GapFinderCreateAiUsageDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
