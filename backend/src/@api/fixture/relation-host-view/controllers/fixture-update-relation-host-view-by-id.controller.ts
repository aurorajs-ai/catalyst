/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import {
  FixtureRelationHostViewDto,
  FixtureUpdateRelationHostViewByIdDto,
} from '@api/fixture/relation-host-view/index.js';
import { FixtureUpdateRelationHostViewByIdHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-view/update')
@Auth('fixture.relationHostView.update')
export class FixtureUpdateRelationHostViewByIdController {
  constructor(private readonly handler: FixtureUpdateRelationHostViewByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update relation-host-view by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureRelationHostViewDto,
  })
  async main(
    @Body() payload: FixtureUpdateRelationHostViewByIdDto,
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
