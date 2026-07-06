/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRunDto } from '@api/gap-finder/study-run';
import { GapFinderFindStudyRunByIdHandler } from '@app/gap-finder/study-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study-run')
@Controller('gap-finder/study-run/find')
@Auth('gapFinder.studyRun.get')
export class GapFinderFindStudyRunByIdController {
  constructor(private readonly handler: GapFinderFindStudyRunByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find study-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderStudyRunDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
