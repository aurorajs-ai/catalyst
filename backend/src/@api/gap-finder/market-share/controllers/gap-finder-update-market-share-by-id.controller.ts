/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import {
  GapFinderMarketShareDto,
  GapFinderUpdateMarketShareByIdDto,
} from '@api/gap-finder/market-share';
import { GapFinderUpdateMarketShareByIdHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-share/update')
@Auth('gapFinder.marketShare.update')
export class GapFinderUpdateMarketShareByIdController {
  constructor(private readonly handler: GapFinderUpdateMarketShareByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update market-share by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderMarketShareDto,
  })
  async main(
    @Body() payload: GapFinderUpdateMarketShareByIdDto,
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
