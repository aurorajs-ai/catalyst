/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderCreateDecisionDto, GapFinderDecisionDto } from '@api/gap-finder/decision';
import { GapFinderCreateDecisionHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] decision')
@Controller('gap-finder/decision/create')
@Auth('gapFinder.decision.create')
export class GapFinderCreateDecisionController {
  constructor(private readonly handler: GapFinderCreateDecisionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create decision' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderDecisionDto,
  })
  async main(
    @Body() payload: GapFinderCreateDecisionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
