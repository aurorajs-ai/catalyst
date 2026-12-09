/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3Dto } from '@api/common/administrative-area-level-3/index.js';
import { CommonFindAdministrativeAreaLevel3Handler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-3')
@Controller('common/administrative-area-level-3/find')
@Auth('common.administrativeAreaLevel3.get')
export class CommonFindAdministrativeAreaLevel3Controller {
  constructor(private readonly handler: CommonFindAdministrativeAreaLevel3Handler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find administrative-area-level-3 according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: CommonAdministrativeAreaLevel3Dto,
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
