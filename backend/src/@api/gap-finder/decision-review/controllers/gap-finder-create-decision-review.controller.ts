/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import {
  GapFinderCreateDecisionReviewDto,
  GapFinderDecisionReviewDto,
} from '@api/gap-finder/decision-review';
import { GapFinderCreateDecisionReviewHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-review/create')
@Auth('gapFinder.decisionReview.create')
export class GapFinderCreateDecisionReviewController {
  constructor(private readonly handler: GapFinderCreateDecisionReviewHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create decision-review' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderDecisionReviewDto,
  })
  async main(
    @Body() payload: GapFinderCreateDecisionReviewDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
