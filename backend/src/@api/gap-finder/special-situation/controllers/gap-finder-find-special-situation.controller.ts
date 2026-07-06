/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderSpecialSituationDto } from '@api/gap-finder/special-situation';
import { GapFinderFindSpecialSituationHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situation/find')
@Auth('gapFinder.specialSituation.get')
export class GapFinderFindSpecialSituationController {
  constructor(private readonly handler: GapFinderFindSpecialSituationHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find special-situation according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderSpecialSituationDto,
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
