/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountryDto, CommonCreateCountryDto } from '@api/common/country/index.js';
import { CommonCreateCountryHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] country')
@Controller('common/country/create')
@Auth('common.country.create')
export class CommonCreateCountryController {
  constructor(private readonly handler: CommonCreateCountryHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create country' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: CommonCountryDto,
  })
  async main(
    @Body() payload: CommonCreateCountryDto,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
