/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import {
  GapFinderTickerHistoryDto,
  GapFinderUpdateTickerHistoryByIdDto,
} from '@api/gap-finder/ticker-history';
import { GapFinderUpdateTickerHistoryByIdHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-history/update')
@Auth('gapFinder.tickerHistory.update')
export class GapFinderUpdateTickerHistoryByIdController {
  constructor(private readonly handler: GapFinderUpdateTickerHistoryByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ticker-history by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderTickerHistoryDto,
  })
  async main(
    @Body() payload: GapFinderUpdateTickerHistoryByIdDto,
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
