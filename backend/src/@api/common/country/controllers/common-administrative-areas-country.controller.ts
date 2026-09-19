/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { CommonCountryDto } from '@api/common/country/index.js';
import { CommonAdministrativeAreasCountryHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] country')
@Controller('common/country/administrative-areas')
@Auth('common.country.get')
export class CommonAdministrativeAreasCountryController {
  constructor(private readonly handler: CommonAdministrativeAreasCountryHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'administrative-areas country' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: CommonCountryDto,
  })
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
