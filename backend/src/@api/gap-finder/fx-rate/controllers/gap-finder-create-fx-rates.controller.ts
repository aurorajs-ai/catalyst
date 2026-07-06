/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderCreateFxRateDto, GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderCreateFxRatesHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rates/create')
@Auth('gapFinder.fxRate.create')
export class GapFinderCreateFxRatesController {
  constructor(private readonly handler: GapFinderCreateFxRatesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create fx-rates in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderFxRateDto],
  })
  @ApiBody({ type: [GapFinderCreateFxRateDto] })
  async main(
    @Body() payload: GapFinderCreateFxRateDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
