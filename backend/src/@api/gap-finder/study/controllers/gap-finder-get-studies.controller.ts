/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderGetStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/studies/get')
@Auth('gapFinder.study.get')
export class GapFinderGetStudiesController {
  constructor(private readonly handler: GapFinderGetStudiesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get studies according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderStudyDto],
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
