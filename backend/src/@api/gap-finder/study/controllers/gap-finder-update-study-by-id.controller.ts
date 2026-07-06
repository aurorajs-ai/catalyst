/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto, GapFinderUpdateStudyByIdDto } from '@api/gap-finder/study';
import { GapFinderUpdateStudyByIdHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/study/update')
@Auth('gapFinder.study.update')
export class GapFinderUpdateStudyByIdController {
  constructor(private readonly handler: GapFinderUpdateStudyByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update study by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderStudyDto,
  })
  async main(
    @Body() payload: GapFinderUpdateStudyByIdDto,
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
