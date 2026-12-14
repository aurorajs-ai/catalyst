/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { FixtureDeleteRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-views/delete')
@Auth('fixture.relationHostView.delete')
export class FixtureDeleteRelationHostViewsController {
  constructor(private readonly handler: FixtureDeleteRelationHostViewsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete relation-host-views in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FixtureRelationHostViewDto],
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
