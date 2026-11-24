/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountryDto } from '@api/common/country/index.js';
import { CommonGetCountriesHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] country')
@Controller('common/countries/get')
@Auth('common.country.get')
export class CommonGetCountriesController {
  constructor(private readonly handler: CommonGetCountriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get countries according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [CommonCountryDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
