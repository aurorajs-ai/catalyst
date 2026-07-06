/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto, GapFinderCreateAiPriceDto } from '@api/gap-finder/ai-price';
import { GapFinderCreateAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-prices/create')
@Auth('gapFinder.aiPrice.create')
export class GapFinderCreateAiPricesController {
  constructor(private readonly handler: GapFinderCreateAiPricesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ai-prices in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderAiPriceDto],
  })
  @ApiBody({ type: [GapFinderCreateAiPriceDto] })
  async main(
    @Body() payload: GapFinderCreateAiPriceDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
