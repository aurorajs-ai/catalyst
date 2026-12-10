/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { FixtureDeleteSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-items/delete')
@Auth('fixture.smallCatalogItem.delete')
export class FixtureDeleteSmallCatalogItemsController {
  constructor(private readonly handler: FixtureDeleteSmallCatalogItemsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete small-catalog-items in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FixtureSmallCatalogItemDto],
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
