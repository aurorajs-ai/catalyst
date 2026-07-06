/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderCreateStudyRunDto, GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderCreateStudyRunHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-run/create')
@Auth('gapFinder.studyRun.create')
export class GapFinderCreateStudyRunController {
  constructor(private readonly handler: GapFinderCreateStudyRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create study-run' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderStudyRunDto,
  })
  async main(
    @Body() payload: GapFinderCreateStudyRunDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
