/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItemDto } from '@api/fixture/large-catalog-item/index.js';
import { FixtureFindLargeCatalogItemByIdHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-item/find')
@Auth('fixture.largeCatalogItem.get')
export class FixtureFindLargeCatalogItemByIdController {
  constructor(private readonly handler: FixtureFindLargeCatalogItemByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find large-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FixtureLargeCatalogItemDto,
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
