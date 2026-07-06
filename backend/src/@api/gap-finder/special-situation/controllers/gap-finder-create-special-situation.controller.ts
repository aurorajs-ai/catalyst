/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import {
  GapFinderCreateSpecialSituationDto,
  GapFinderSpecialSituationDto,
} from '@api/gap-finder/special-situation';
import { GapFinderCreateSpecialSituationHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situation/create')
@Auth('gapFinder.specialSituation.create')
export class GapFinderCreateSpecialSituationController {
  constructor(private readonly handler: GapFinderCreateSpecialSituationHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create special-situation' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderSpecialSituationDto,
  })
  async main(
    @Body() payload: GapFinderCreateSpecialSituationDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
