/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto, GapFinderCreateCompanyDto } from '@api/gap-finder/company';
import { GapFinderCreateCompaniesHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/companies/create')
@Auth('gapFinder.company.create')
export class GapFinderCreateCompaniesController {
  constructor(private readonly handler: GapFinderCreateCompaniesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create companies in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderCompanyDto],
  })
  @ApiBody({ type: [GapFinderCreateCompanyDto] })
  async main(
    @Body() payload: GapFinderCreateCompanyDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
