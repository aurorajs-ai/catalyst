/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderDeleteStudyByIdHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/study/delete')
@Auth('gapFinder.study.delete')
export class GapFinderDeleteStudyByIdController {
  constructor(private readonly handler: GapFinderDeleteStudyByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete study by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderStudyDto,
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
