/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShareDto } from '@api/gap-finder/market-share';
import { GapFinderFindMarketShareByIdHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-share/find')
@Auth('gapFinder.marketShare.get')
export class GapFinderFindMarketShareByIdController {
  constructor(private readonly handler: GapFinderFindMarketShareByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find market-share by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderMarketShareDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
