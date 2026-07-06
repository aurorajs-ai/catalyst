/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecisionDto, GapFinderUpdateDecisionsDto } from '@api/gap-finder/decision';
import { GapFinderUpdateDecisionsHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decisions/update')
@Auth('gapFinder.decision.update')
export class GapFinderUpdateDecisionsController {
  constructor(private readonly handler: GapFinderUpdateDecisionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update decisions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderDecisionDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateDecisionsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
