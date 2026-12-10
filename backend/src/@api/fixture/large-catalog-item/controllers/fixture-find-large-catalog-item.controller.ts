/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureFindLargeCatalogItemHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-item/find')
@Auth('fixture.largeCatalogItem.get')
export class FixtureFindLargeCatalogItemController {
  constructor(private readonly handler: FixtureFindLargeCatalogItemHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find large-catalog-item according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: FixtureLargeCatalogItemDto,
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
