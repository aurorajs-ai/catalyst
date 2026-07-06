/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderDeleteDecisionReviewsHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-reviews/delete')
@Auth('gapFinder.decisionReview.delete')
export class GapFinderDeleteDecisionReviewsController {
  constructor(private readonly handler: GapFinderDeleteDecisionReviewsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete decision-reviews in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderDecisionReviewDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
