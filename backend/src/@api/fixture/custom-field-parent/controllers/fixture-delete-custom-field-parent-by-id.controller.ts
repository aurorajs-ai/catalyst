/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParentDto } from '@api/fixture/custom-field-parent/index.js';
import { FixtureDeleteCustomFieldParentByIdHandler } from '@app/fixture/custom-field-parent/index.js';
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

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parent/delete')
@Auth('fixture.customFieldParent.delete')
export class FixtureDeleteCustomFieldParentByIdController {
  constructor(private readonly handler: FixtureDeleteCustomFieldParentByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete custom-field-parent by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FixtureCustomFieldParentDto,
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
