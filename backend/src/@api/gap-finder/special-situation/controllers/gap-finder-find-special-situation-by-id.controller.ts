/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituationDto } from '@api/gap-finder/special-situation';
import { GapFinderFindSpecialSituationByIdHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situation/find')
@Auth('gapFinder.specialSituation.get')
export class GapFinderFindSpecialSituationByIdController {
  constructor(private readonly handler: GapFinderFindSpecialSituationByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find special-situation by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderSpecialSituationDto,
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
