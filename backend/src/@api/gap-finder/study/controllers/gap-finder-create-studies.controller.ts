/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyDto, GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderCreateStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/studies/create')
@Auth('gapFinder.study.create')
export class GapFinderCreateStudiesController {
  constructor(private readonly handler: GapFinderCreateStudiesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create studies in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderStudyDto],
  })
  @ApiBody({ type: [GapFinderCreateStudyDto] })
  async main(
    @Body() payload: GapFinderCreateStudyDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
