/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCreateCustomFieldParentDto,
  FixtureCustomFieldParentDto,
} from '@api/fixture/custom-field-parent/index.js';
import { FixtureCreateCustomFieldParentHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parent/create')
@Auth('fixture.customFieldParent.create')
export class FixtureCreateCustomFieldParentController {
  constructor(private readonly handler: FixtureCreateCustomFieldParentHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-parent' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureCustomFieldParentDto,
  })
  async main(
    @Body() payload: FixtureCreateCustomFieldParentDto,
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
