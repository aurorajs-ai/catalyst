/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import {
  GapFinderCreateTickerHistoryDto,
  GapFinderTickerHistoryDto,
} from '@api/gap-finder/ticker-history';
import { GapFinderCreateTickerHistoryHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-history/create')
@Auth('gapFinder.tickerHistory.create')
export class GapFinderCreateTickerHistoryController {
  constructor(private readonly handler: GapFinderCreateTickerHistoryHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ticker-history' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderTickerHistoryDto,
  })
  async main(
    @Body() payload: GapFinderCreateTickerHistoryDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
