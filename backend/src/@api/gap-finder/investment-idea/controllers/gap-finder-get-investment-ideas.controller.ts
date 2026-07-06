/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdeaDto } from '@api/gap-finder/investment-idea';
import { GapFinderGetInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-ideas/get')
@Auth('gapFinder.investmentIdea.get')
export class GapFinderGetInvestmentIdeasController {
  constructor(private readonly handler: GapFinderGetInvestmentIdeasHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get investment-ideas according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderInvestmentIdeaDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
