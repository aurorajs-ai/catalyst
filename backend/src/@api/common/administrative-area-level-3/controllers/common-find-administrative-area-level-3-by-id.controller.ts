/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3Dto } from '@api/common/administrative-area-level-3/index.js';
import { CommonFindAdministrativeAreaLevel3ByIdHandler } from '@app/common/administrative-area-level-3/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-3')
@Controller('common/administrative-area-level-3/find')
@Auth('common.administrativeAreaLevel3.get')
export class CommonFindAdministrativeAreaLevel3ByIdController {
  constructor(private readonly handler: CommonFindAdministrativeAreaLevel3ByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find administrative-area-level-3 by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: CommonAdministrativeAreaLevel3Dto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
