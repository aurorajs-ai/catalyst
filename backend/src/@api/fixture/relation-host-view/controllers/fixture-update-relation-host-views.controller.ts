/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import {
  FixtureRelationHostViewDto,
  FixtureUpdateRelationHostViewsDto,
} from '@api/fixture/relation-host-view/index.js';
import { FixtureUpdateRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-views/update')
@Auth('fixture.relationHostView.update')
export class FixtureUpdateRelationHostViewsController {
  constructor(private readonly handler: FixtureUpdateRelationHostViewsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update relation-host-views' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureRelationHostViewDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateRelationHostViewsDto,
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
