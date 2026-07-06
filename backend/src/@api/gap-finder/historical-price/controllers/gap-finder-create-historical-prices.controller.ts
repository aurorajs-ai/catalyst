/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import {
  GapFinderCreateHistoricalPriceDto,
  GapFinderHistoricalPriceDto,
} from '@api/gap-finder/historical-price';
import { GapFinderCreateHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-prices/create')
@Auth('gapFinder.historicalPrice.create')
export class GapFinderCreateHistoricalPricesController {
  constructor(private readonly handler: GapFinderCreateHistoricalPricesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create historical-prices in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderHistoricalPriceDto],
  })
  @ApiBody({ type: [GapFinderCreateHistoricalPriceDto] })
  async main(
    @Body() payload: GapFinderCreateHistoricalPriceDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
