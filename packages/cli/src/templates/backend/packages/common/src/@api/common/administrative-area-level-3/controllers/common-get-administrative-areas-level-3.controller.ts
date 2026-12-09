/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3Dto } from '@api/common/administrative-area-level-3/index.js';
import { CommonGetAdministrativeAreasLevel3Handler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-3')
@Controller('common/administrative-areas-level-3/get')
@Auth('common.administrativeAreaLevel3.get')
export class CommonGetAdministrativeAreasLevel3Controller {
  constructor(private readonly handler: CommonGetAdministrativeAreasLevel3Handler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get administrative-areas-level-3 according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [CommonAdministrativeAreaLevel3Dto],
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
