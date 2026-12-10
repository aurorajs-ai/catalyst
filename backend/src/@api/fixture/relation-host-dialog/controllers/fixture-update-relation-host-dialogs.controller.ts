/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureRelationHostDialogDto,
  FixtureUpdateRelationHostDialogsDto,
} from '@api/fixture/relation-host-dialog/index.js';
import { FixtureUpdateRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialogs/update')
@Auth('fixture.relationHostDialog.update')
export class FixtureUpdateRelationHostDialogsController {
  constructor(private readonly handler: FixtureUpdateRelationHostDialogsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update relation-host-dialogs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureRelationHostDialogDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateRelationHostDialogsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
