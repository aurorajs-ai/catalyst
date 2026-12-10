/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItemDto } from '@api/fixture/small-catalog-item/index.js';
import { FixtureFindSmallCatalogItemByIdHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-item/find')
@Auth('fixture.smallCatalogItem.get')
export class FixtureFindSmallCatalogItemByIdController {
  constructor(private readonly handler: FixtureFindSmallCatalogItemByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find small-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FixtureSmallCatalogItemDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
