/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import {
  GapFinderCreateMarketShareDto,
  GapFinderMarketShareDto,
} from '@api/gap-finder/market-share';
import { GapFinderCreateMarketShareHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-share/create')
@Auth('gapFinder.marketShare.create')
export class GapFinderCreateMarketShareController {
  constructor(private readonly handler: GapFinderCreateMarketShareHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create market-share' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderMarketShareDto,
  })
  async main(
    @Body() payload: GapFinderCreateMarketShareDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
