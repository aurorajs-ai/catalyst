/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import {
  GapFinderCreateHistoricalPriceDto,
  GapFinderHistoricalPriceDto,
} from '@api/gap-finder/historical-price';
import { GapFinderCreateHistoricalPriceHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-price/create')
@Auth('gapFinder.historicalPrice.create')
export class GapFinderCreateHistoricalPriceController {
  constructor(private readonly handler: GapFinderCreateHistoricalPriceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create historical-price' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderHistoricalPriceDto,
  })
  async main(
    @Body() payload: GapFinderCreateHistoricalPriceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
