/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderCreateStudyDto, GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderCreateStudyHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/study/create')
@Auth('gapFinder.study.create')
export class GapFinderCreateStudyController {
  constructor(private readonly handler: GapFinderCreateStudyHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create study' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderStudyDto,
  })
  async main(
    @Body() payload: GapFinderCreateStudyDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
