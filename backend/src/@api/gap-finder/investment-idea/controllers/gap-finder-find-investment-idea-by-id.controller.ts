/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdeaDto } from '@api/gap-finder/investment-idea';
import { GapFinderFindInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-idea/find')
@Auth('gapFinder.investmentIdea.get')
export class GapFinderFindInvestmentIdeaByIdController {
  constructor(private readonly handler: GapFinderFindInvestmentIdeaByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find investment-idea by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderInvestmentIdeaDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
