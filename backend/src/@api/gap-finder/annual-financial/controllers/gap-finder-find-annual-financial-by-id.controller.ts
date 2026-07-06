/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancialDto } from '@api/gap-finder/annual-financial';
import { GapFinderFindAnnualFinancialByIdHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financial/find')
@Auth('gapFinder.annualFinancial.get')
export class GapFinderFindAnnualFinancialByIdController {
  constructor(private readonly handler: GapFinderFindAnnualFinancialByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find annual-financial by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderAnnualFinancialDto,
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
