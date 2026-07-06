/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderPaginateDecisionReviewsHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-reviews/paginate')
@Auth('gapFinder.decisionReview.get')
export class GapFinderPaginateDecisionReviewsController {
  constructor(private readonly handler: GapFinderPaginateDecisionReviewsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate decision-reviews' })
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
