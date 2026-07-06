/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import {
  GapFinderSpecialSituationDto,
  GapFinderUpdateSpecialSituationsDto,
} from '@api/gap-finder/special-situation';
import { GapFinderUpdateSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situations/update')
@Auth('gapFinder.specialSituation.update')
export class GapFinderUpdateSpecialSituationsController {
  constructor(private readonly handler: GapFinderUpdateSpecialSituationsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update special-situations' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderSpecialSituationDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateSpecialSituationsDto,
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
