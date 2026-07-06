/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { GapFinderPaginateSpecialSituationsHandler } from '@app/gap-finder/special-situation';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] special-situation')
@Controller('gap-finder/special-situations/paginate')
@Auth('gapFinder.specialSituation.get')
export class GapFinderPaginateSpecialSituationsController {
  constructor(private readonly handler: GapFinderPaginateSpecialSituationsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate special-situations' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
