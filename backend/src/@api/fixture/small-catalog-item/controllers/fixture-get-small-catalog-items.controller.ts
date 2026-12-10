/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { FixtureGetSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-items/get')
@Auth('fixture.smallCatalogItem.get')
export class FixtureGetSmallCatalogItemsController {
  constructor(private readonly handler: FixtureGetSmallCatalogItemsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get small-catalog-items according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [FixtureSmallCatalogItemDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
