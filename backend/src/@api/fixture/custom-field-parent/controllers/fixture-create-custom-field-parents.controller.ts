/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCreateCustomFieldParentDto,
  FixtureCustomFieldParentDto,
} from '@api/fixture/custom-field-parent/index.js';
import { FixtureCreateCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parents/create')
@Auth('fixture.customFieldParent.create')
export class FixtureCreateCustomFieldParentsController {
  constructor(private readonly handler: FixtureCreateCustomFieldParentsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-parents in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureCustomFieldParentDto],
  })
  @ApiBody({ type: [FixtureCreateCustomFieldParentDto] })
  async main(
    @Body() payload: FixtureCreateCustomFieldParentDto[],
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
