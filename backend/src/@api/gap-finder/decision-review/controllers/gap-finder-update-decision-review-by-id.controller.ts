/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import {
  GapFinderDecisionReviewDto,
  GapFinderUpdateDecisionReviewByIdDto,
} from '@api/gap-finder/decision-review';
import { GapFinderUpdateDecisionReviewByIdHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-review/update')
@Auth('gapFinder.decisionReview.update')
export class GapFinderUpdateDecisionReviewByIdController {
  constructor(private readonly handler: GapFinderUpdateDecisionReviewByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update decision-review by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderDecisionReviewDto,
  })
  async main(
    @Body() payload: GapFinderUpdateDecisionReviewByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
