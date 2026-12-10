/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { FixtureDeleteSmallCatalogItemByIdHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-item/delete')
@Auth('fixture.smallCatalogItem.delete')
export class FixtureDeleteSmallCatalogItemByIdController {
  constructor(private readonly handler: FixtureDeleteSmallCatalogItemByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete small-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FixtureSmallCatalogItemDto,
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
