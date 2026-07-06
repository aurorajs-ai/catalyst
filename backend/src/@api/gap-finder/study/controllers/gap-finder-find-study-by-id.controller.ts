/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudyDto } from '@api/gap-finder/study';
import { GapFinderFindStudyByIdHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] study')
@Controller('gap-finder/study/find')
@Auth('gapFinder.study.get')
export class GapFinderFindStudyByIdController {
  constructor(private readonly handler: GapFinderFindStudyByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find study by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderStudyDto,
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
