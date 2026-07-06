/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import {
  GapFinderTickerHistoryDto,
  GapFinderUpdateTickerHistoriesDto,
} from '@api/gap-finder/ticker-history';
import { GapFinderUpdateTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-histories/update')
@Auth('gapFinder.tickerHistory.update')
export class GapFinderUpdateTickerHistoriesController {
  constructor(private readonly handler: GapFinderUpdateTickerHistoriesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ticker-histories' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderTickerHistoryDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateTickerHistoriesDto,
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
