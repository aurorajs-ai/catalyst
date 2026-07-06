/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import {
  GapFinderMarketShareDto,
  GapFinderUpdateMarketSharesDto,
} from '@api/gap-finder/market-share';
import { GapFinderUpdateMarketSharesHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-shares/update')
@Auth('gapFinder.marketShare.update')
export class GapFinderUpdateMarketSharesController {
  constructor(private readonly handler: GapFinderUpdateMarketSharesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update market-shares' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderMarketShareDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateMarketSharesDto,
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
