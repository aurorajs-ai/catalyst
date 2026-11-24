/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCustomFieldParentDto,
  FixtureUpdateCustomFieldParentByIdDto,
} from '@api/fixture/custom-field-parent/index.js';
import { FixtureUpdateCustomFieldParentByIdHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  ContentLanguage,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parent/update')
@Auth('fixture.customFieldParent.update')
export class FixtureUpdateCustomFieldParentByIdController {
  constructor(private readonly handler: FixtureUpdateCustomFieldParentByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-parent by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureCustomFieldParentDto,
  })
  async main(
    @Body() payload: FixtureUpdateCustomFieldParentByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
