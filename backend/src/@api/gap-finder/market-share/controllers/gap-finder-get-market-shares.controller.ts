/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShareDto } from '@api/gap-finder/market-share';
import { GapFinderGetMarketSharesHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-shares/get')
@Auth('gapFinder.marketShare.get')
export class GapFinderGetMarketSharesController {
  constructor(private readonly handler: GapFinderGetMarketSharesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get market-shares according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderMarketShareDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
