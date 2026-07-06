/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import {
  GapFinderHistoricalPriceDto,
  GapFinderUpdateHistoricalPriceByIdDto,
} from '@api/gap-finder/historical-price';
import { GapFinderUpdateHistoricalPriceByIdHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-price/update')
@Auth('gapFinder.historicalPrice.update')
export class GapFinderUpdateHistoricalPriceByIdController {
  constructor(private readonly handler: GapFinderUpdateHistoricalPriceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update historical-price by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderHistoricalPriceDto,
  })
  async main(
    @Body() payload: GapFinderUpdateHistoricalPriceByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
