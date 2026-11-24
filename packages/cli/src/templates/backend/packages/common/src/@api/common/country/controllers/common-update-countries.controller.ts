/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountryDto, CommonUpdateCountriesDto } from '@api/common/country/index.js';
import { CommonUpdateCountriesHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] country')
@Controller('common/countries/update')
@Auth('common.country.update')
export class CommonUpdateCountriesController {
  constructor(private readonly handler: CommonUpdateCountriesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update countries' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: CommonCountryDto,
  })
  async main(
    @Body('payload') payload: CommonUpdateCountriesDto,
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
