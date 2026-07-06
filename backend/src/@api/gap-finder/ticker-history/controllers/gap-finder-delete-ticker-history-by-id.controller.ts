/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistoryDto } from '@api/gap-finder/ticker-history';
import { GapFinderDeleteTickerHistoryByIdHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-history/delete')
@Auth('gapFinder.tickerHistory.delete')
export class GapFinderDeleteTickerHistoryByIdController {
  constructor(private readonly handler: GapFinderDeleteTickerHistoryByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ticker-history by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderTickerHistoryDto,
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
