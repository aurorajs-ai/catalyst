/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureRelationHostDialogDto,
  FixtureUpdateRelationHostDialogByIdDto,
} from '@api/fixture/relation-host-dialog/index.js';
import { FixtureUpdateRelationHostDialogByIdHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialog/update')
@Auth('fixture.relationHostDialog.update')
export class FixtureUpdateRelationHostDialogByIdController {
  constructor(private readonly handler: FixtureUpdateRelationHostDialogByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update relation-host-dialog by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureRelationHostDialogDto,
  })
  async main(
    @Body() payload: FixtureUpdateRelationHostDialogByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
