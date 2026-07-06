/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderGetDecisionReviewsHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-reviews/get')
@Auth('gapFinder.decisionReview.get')
export class GapFinderGetDecisionReviewsController {
  constructor(private readonly handler: GapFinderGetDecisionReviewsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get decision-reviews according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderDecisionReviewDto],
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
