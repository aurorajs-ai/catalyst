/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReviewDto } from '@api/gap-finder/decision-review';
import { GapFinderDeleteDecisionReviewByIdHandler } from '@app/gap-finder/decision-review';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision-review')
@Controller('gap-finder/decision-review/delete')
@Auth('gapFinder.decisionReview.delete')
export class GapFinderDeleteDecisionReviewByIdController {
  constructor(private readonly handler: GapFinderDeleteDecisionReviewByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete decision-review by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderDecisionReviewDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
