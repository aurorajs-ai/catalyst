/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import {
  GapFinderCreateSpecialSituationDto,
  GapFinderSpecialSituationDto,
} from '@api/gap-finder/special-situation';
import { GapFinderCreateSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situations/create')
@Auth('gapFinder.specialSituation.create')
export class GapFinderCreateSpecialSituationsController {
  constructor(private readonly handler: GapFinderCreateSpecialSituationsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create special-situations in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderSpecialSituationDto],
  })
  @ApiBody({ type: [GapFinderCreateSpecialSituationDto] })
  async main(
    @Body() payload: GapFinderCreateSpecialSituationDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
