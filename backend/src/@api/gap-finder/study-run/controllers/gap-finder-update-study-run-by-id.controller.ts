/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto, GapFinderUpdateStudyRunByIdDto } from '@api/gap-finder/study-run';
import { GapFinderUpdateStudyRunByIdHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-run/update')
@Auth('gapFinder.studyRun.update')
export class GapFinderUpdateStudyRunByIdController {
  constructor(private readonly handler: GapFinderUpdateStudyRunByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update study-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderStudyRunDto,
  })
  async main(
    @Body() payload: GapFinderUpdateStudyRunByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
