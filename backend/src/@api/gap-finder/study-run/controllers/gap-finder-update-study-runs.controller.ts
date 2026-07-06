/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto, GapFinderUpdateStudyRunsDto } from '@api/gap-finder/study-run';
import { GapFinderUpdateStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-runs/update')
@Auth('gapFinder.studyRun.update')
export class GapFinderUpdateStudyRunsController {
  constructor(private readonly handler: GapFinderUpdateStudyRunsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update study-runs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderStudyRunDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateStudyRunsDto,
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
