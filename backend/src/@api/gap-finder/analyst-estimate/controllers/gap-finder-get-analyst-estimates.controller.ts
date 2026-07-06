/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimateDto } from '@api/gap-finder/analyst-estimate';
import { GapFinderGetAnalystEstimatesHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimates/get')
@Auth('gapFinder.analystEstimate.get')
export class GapFinderGetAnalystEstimatesController {
  constructor(private readonly handler: GapFinderGetAnalystEstimatesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get analyst-estimates according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderAnalystEstimateDto],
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
