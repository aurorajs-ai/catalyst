/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderFindDecisionReviewByIdHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-review/find')
@Auth('gapFinder.decisionReview.get')
export class GapFinderFindDecisionReviewByIdController {
  constructor(private readonly handler: GapFinderFindDecisionReviewByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find decision-review by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderDecisionReviewDto,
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
