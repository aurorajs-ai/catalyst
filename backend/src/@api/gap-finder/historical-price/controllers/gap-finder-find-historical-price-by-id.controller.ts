/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPriceDto } from '@api/gap-finder/historical-price';
import { GapFinderFindHistoricalPriceByIdHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-price/find')
@Auth('gapFinder.historicalPrice.get')
export class GapFinderFindHistoricalPriceByIdController {
  constructor(private readonly handler: GapFinderFindHistoricalPriceByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find historical-price by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderHistoricalPriceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
