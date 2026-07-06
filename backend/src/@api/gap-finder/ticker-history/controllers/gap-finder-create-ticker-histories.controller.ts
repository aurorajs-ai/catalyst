/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import {
  GapFinderCreateTickerHistoryDto,
  GapFinderTickerHistoryDto,
} from '@api/gap-finder/ticker-history';
import { GapFinderCreateTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-histories/create')
@Auth('gapFinder.tickerHistory.create')
export class GapFinderCreateTickerHistoriesController {
  constructor(private readonly handler: GapFinderCreateTickerHistoriesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ticker-histories in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderTickerHistoryDto],
  })
  @ApiBody({ type: [GapFinderCreateTickerHistoryDto] })
  async main(
    @Body() payload: GapFinderCreateTickerHistoryDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
