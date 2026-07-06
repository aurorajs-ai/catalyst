/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompanyDto, GapFinderUpdateCompanyByIdDto } from '@api/gap-finder/company';
import { GapFinderUpdateCompanyByIdHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] company')
@Controller('gap-finder/company/update')
@Auth('gapFinder.company.update')
export class GapFinderUpdateCompanyByIdController {
  constructor(private readonly handler: GapFinderUpdateCompanyByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update company by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderCompanyDto,
  })
  async main(
    @Body() payload: GapFinderUpdateCompanyByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
