/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItemDto } from '@api/fixture/stateful-item/index.js';
import { FixtureDeleteStatefulItemByIdHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] stateful-item')
@Controller('fixture/stateful-item/delete')
@Auth('fixture.statefulItem.delete')
export class FixtureDeleteStatefulItemByIdController {
  constructor(private readonly handler: FixtureDeleteStatefulItemByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete stateful-item by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FixtureStatefulItemDto,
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
