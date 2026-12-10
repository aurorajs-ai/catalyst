/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureDeleteLargeCatalogItemByIdHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-item/delete')
@Auth('fixture.largeCatalogItem.delete')
export class FixtureDeleteLargeCatalogItemByIdController {
  constructor(private readonly handler: FixtureDeleteLargeCatalogItemByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete large-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FixtureLargeCatalogItemDto,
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
