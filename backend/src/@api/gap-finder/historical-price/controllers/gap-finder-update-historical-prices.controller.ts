/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import {
  GapFinderHistoricalPriceDto,
  GapFinderUpdateHistoricalPricesDto,
} from '@api/gap-finder/historical-price';
import { GapFinderUpdateHistoricalPricesHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-prices/update')
@Auth('gapFinder.historicalPrice.update')
export class GapFinderUpdateHistoricalPricesController {
  constructor(private readonly handler: GapFinderUpdateHistoricalPricesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update historical-prices' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderHistoricalPriceDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateHistoricalPricesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
