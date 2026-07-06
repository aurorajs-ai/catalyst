/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionDto, GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderCreateDecisionsHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decisions/create')
@Auth('gapFinder.decision.create')
export class GapFinderCreateDecisionsController {
  constructor(private readonly handler: GapFinderCreateDecisionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create decisions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderDecisionDto],
  })
  @ApiBody({ type: [GapFinderCreateDecisionDto] })
  async main(
    @Body() payload: GapFinderCreateDecisionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
