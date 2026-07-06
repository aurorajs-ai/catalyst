/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto, GapFinderCreateCompanyDto } from '@api/gap-finder/company';
import { GapFinderCreateCompanyHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/company/create')
@Auth('gapFinder.company.create')
export class GapFinderCreateCompanyController {
  constructor(private readonly handler: GapFinderCreateCompanyHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create company' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderCompanyDto,
  })
  async main(
    @Body() payload: GapFinderCreateCompanyDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
