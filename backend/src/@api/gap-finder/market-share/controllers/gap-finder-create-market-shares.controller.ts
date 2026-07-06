/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import {
  GapFinderCreateMarketShareDto,
  GapFinderMarketShareDto,
} from '@api/gap-finder/market-share';
import { GapFinderCreateMarketSharesHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-shares/create')
@Auth('gapFinder.marketShare.create')
export class GapFinderCreateMarketSharesController {
  constructor(private readonly handler: GapFinderCreateMarketSharesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create market-shares in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderMarketShareDto],
  })
  @ApiBody({ type: [GapFinderCreateMarketShareDto] })
  async main(
    @Body() payload: GapFinderCreateMarketShareDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
