/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunDto, GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderCreateStudyRunsHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-runs/create')
@Auth('gapFinder.studyRun.create')
export class GapFinderCreateStudyRunsController {
  constructor(private readonly handler: GapFinderCreateStudyRunsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create study-runs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderStudyRunDto],
  })
  @ApiBody({ type: [GapFinderCreateStudyRunDto] })
  async main(
    @Body() payload: GapFinderCreateStudyRunDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
