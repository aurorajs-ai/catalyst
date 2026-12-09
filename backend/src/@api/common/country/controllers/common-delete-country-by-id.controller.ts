/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountryDto } from '@api/common/country/index.js';
import { CommonDeleteCountryByIdHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  ContentLanguage,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] country')
@Controller('common/country/delete')
@Auth('common.country.delete')
export class CommonDeleteCountryByIdController {
  constructor(private readonly handler: CommonDeleteCountryByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete country by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: CommonCountryDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
