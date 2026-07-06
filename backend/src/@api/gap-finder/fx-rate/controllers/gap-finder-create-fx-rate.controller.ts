/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderCreateFxRateDto, GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderCreateFxRateHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rate/create')
@Auth('gapFinder.fxRate.create')
export class GapFinderCreateFxRateController {
  constructor(private readonly handler: GapFinderCreateFxRateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create fx-rate' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderFxRateDto,
  })
  async main(
    @Body() payload: GapFinderCreateFxRateDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
