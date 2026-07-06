/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPriceDto } from '@api/gap-finder/historical-price';
import { GapFinderGetHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-prices/get')
@Auth('gapFinder.historicalPrice.get')
export class GapFinderGetHistoricalPricesController {
  constructor(private readonly handler: GapFinderGetHistoricalPricesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get historical-prices according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderHistoricalPriceDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
