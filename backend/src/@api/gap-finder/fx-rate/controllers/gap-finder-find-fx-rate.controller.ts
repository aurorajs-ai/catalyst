/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderFindFxRateHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rate/find')
@Auth('gapFinder.fxRate.get')
export class GapFinderFindFxRateController {
  constructor(private readonly handler: GapFinderFindFxRateHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find fx-rate according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderFxRateDto,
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
