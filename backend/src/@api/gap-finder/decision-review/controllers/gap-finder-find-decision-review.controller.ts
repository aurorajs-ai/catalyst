/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderFindDecisionReviewHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-review/find')
@Auth('gapFinder.decisionReview.get')
export class GapFinderFindDecisionReviewController {
  constructor(private readonly handler: GapFinderFindDecisionReviewHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find decision-review according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderDecisionReviewDto,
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
