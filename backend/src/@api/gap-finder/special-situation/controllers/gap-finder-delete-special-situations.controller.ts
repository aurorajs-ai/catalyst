/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituationDto } from '@api/gap-finder/special-situation';
import { GapFinderDeleteSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situations/delete')
@Auth('gapFinder.specialSituation.delete')
export class GapFinderDeleteSpecialSituationsController {
  constructor(private readonly handler: GapFinderDeleteSpecialSituationsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete special-situations in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderSpecialSituationDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
