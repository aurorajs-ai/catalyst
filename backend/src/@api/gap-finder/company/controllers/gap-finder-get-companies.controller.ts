/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto } from '@api/gap-finder/company';
import { GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/companies/get')
@Auth('gapFinder.company.get')
export class GapFinderGetCompaniesController {
  constructor(private readonly handler: GapFinderGetCompaniesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get companies according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderCompanyDto],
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
