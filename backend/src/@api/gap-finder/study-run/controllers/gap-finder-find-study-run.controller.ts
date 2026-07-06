/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderFindStudyRunHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-run/find')
@Auth('gapFinder.studyRun.get')
export class GapFinderFindStudyRunController {
  constructor(private readonly handler: GapFinderFindStudyRunHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find study-run according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderStudyRunDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
