/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto, GapFinderCreateAiPriceDto } from '@api/gap-finder/ai-price';
import { GapFinderCreateAiPriceHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-price/create')
@Auth('gapFinder.aiPrice.create')
export class GapFinderCreateAiPriceController {
  constructor(private readonly handler: GapFinderCreateAiPriceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ai-price' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAiPriceDto,
  })
  async main(
    @Body() payload: GapFinderCreateAiPriceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
