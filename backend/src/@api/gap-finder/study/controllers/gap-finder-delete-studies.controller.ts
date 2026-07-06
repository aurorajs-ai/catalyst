/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderDeleteStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/studies/delete')
@Auth('gapFinder.study.delete')
export class GapFinderDeleteStudiesController {
  constructor(private readonly handler: GapFinderDeleteStudiesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete studies in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderStudyDto],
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
