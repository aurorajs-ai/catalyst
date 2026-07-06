/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderDeleteStudyRunByIdHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-run/delete')
@Auth('gapFinder.studyRun.delete')
export class GapFinderDeleteStudyRunByIdController {
  constructor(private readonly handler: GapFinderDeleteStudyRunByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete study-run by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderStudyRunDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
