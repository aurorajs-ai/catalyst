/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderCreateInvestmentIdeaDto,
  GapFinderInvestmentIdeaDto,
} from '@api/gap-finder/investment-idea';
import { GapFinderCreateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-ideas/create')
@Auth('gapFinder.investmentIdea.create')
export class GapFinderCreateInvestmentIdeasController {
  constructor(private readonly handler: GapFinderCreateInvestmentIdeasHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create investment-ideas in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderInvestmentIdeaDto],
  })
  @ApiBody({ type: [GapFinderCreateInvestmentIdeaDto] })
  async main(
    @Body() payload: GapFinderCreateInvestmentIdeaDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
