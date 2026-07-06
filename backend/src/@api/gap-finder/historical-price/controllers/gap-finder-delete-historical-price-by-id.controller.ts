/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPriceDto } from '@api/gap-finder/historical-price';
import { GapFinderDeleteHistoricalPriceByIdHandler } from '@app/gap-finder/historical-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] historical-price')
@Controller('gap-finder/historical-price/delete')
@Auth('gapFinder.historicalPrice.delete')
export class GapFinderDeleteHistoricalPriceByIdController {
  constructor(private readonly handler: GapFinderDeleteHistoricalPriceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete historical-price by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderHistoricalPriceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
