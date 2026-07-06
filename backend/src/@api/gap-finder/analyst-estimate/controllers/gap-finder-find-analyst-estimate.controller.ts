/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimateDto } from '@api/gap-finder/analyst-estimate';
import { GapFinderFindAnalystEstimateHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimate/find')
@Auth('gapFinder.analystEstimate.get')
export class GapFinderFindAnalystEstimateController {
  constructor(private readonly handler: GapFinderFindAnalystEstimateHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find analyst-estimate according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAnalystEstimateDto,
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
