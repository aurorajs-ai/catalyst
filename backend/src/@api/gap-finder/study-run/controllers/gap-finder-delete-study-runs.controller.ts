/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderDeleteStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-runs/delete')
@Auth('gapFinder.studyRun.delete')
export class GapFinderDeleteStudyRunsController {
  constructor(private readonly handler: GapFinderDeleteStudyRunsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete study-runs in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderStudyRunDto],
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
