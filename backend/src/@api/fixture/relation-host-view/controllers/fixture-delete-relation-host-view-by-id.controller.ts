/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostViewDto } from '@api/fixture/relation-host-view/index.js';
import { FixtureDeleteRelationHostViewByIdHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-view/delete')
@Auth('fixture.relationHostView.delete')
export class FixtureDeleteRelationHostViewByIdController {
  constructor(private readonly handler: FixtureDeleteRelationHostViewByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete relation-host-view by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FixtureRelationHostViewDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
