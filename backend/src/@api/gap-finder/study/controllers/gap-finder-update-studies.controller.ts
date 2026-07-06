/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto, GapFinderUpdateStudiesDto } from '@api/gap-finder/study';
import { GapFinderUpdateStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/studies/update')
@Auth('gapFinder.study.update')
export class GapFinderUpdateStudiesController {
  constructor(private readonly handler: GapFinderUpdateStudiesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update studies' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderStudyDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateStudiesDto,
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
