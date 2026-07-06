/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderCreateInvestmentIdeaDto,
  GapFinderInvestmentIdeaDto,
} from '@api/gap-finder/investment-idea';
import { GapFinderCreateInvestmentIdeaHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-idea/create')
@Auth('gapFinder.investmentIdea.create')
export class GapFinderCreateInvestmentIdeaController {
  constructor(private readonly handler: GapFinderCreateInvestmentIdeaHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create investment-idea' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderInvestmentIdeaDto,
  })
  async main(
    @Body() payload: GapFinderCreateInvestmentIdeaDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
