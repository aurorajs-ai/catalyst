/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto, GapFinderUpdateCompaniesDto } from '@api/gap-finder/company';
import { GapFinderUpdateCompaniesHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/companies/update')
@Auth('gapFinder.company.update')
export class GapFinderUpdateCompaniesController {
  constructor(private readonly handler: GapFinderUpdateCompaniesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update companies' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderCompanyDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateCompaniesDto,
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
