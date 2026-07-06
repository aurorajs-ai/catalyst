/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderDeleteFxRatesHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rates/delete')
@Auth('gapFinder.fxRate.delete')
export class GapFinderDeleteFxRatesController {
  constructor(private readonly handler: GapFinderDeleteFxRatesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete fx-rates in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderFxRateDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
