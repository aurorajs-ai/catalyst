/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderInvestmentIdeaDto,
  GapFinderUpdateInvestmentIdeasDto,
} from '@api/gap-finder/investment-idea';
import { GapFinderUpdateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-ideas/update')
@Auth('gapFinder.investmentIdea.update')
export class GapFinderUpdateInvestmentIdeasController {
  constructor(private readonly handler: GapFinderUpdateInvestmentIdeasHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update investment-ideas' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderInvestmentIdeaDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateInvestmentIdeasDto,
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
