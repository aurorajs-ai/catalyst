/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { FixtureRelationHostDialogDto } from '@api/fixture/relation-host-dialog/index.js';
import { FixtureDeleteRelationHostDialogsHandler } from '@app/fixture/relation-host-dialog/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-dialog')
@Controller('fixture/relation-host-dialogs/delete')
@Auth('fixture.relationHostDialog.delete')
export class FixtureDeleteRelationHostDialogsController {
  constructor(private readonly handler: FixtureDeleteRelationHostDialogsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete relation-host-dialogs in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FixtureRelationHostDialogDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
