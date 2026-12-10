/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureMaxSmallCatalogItemHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-item/max')
@Auth('fixture.smallCatalogItem.get')
export class FixtureMaxSmallCatalogItemController {
  constructor(private readonly handler: FixtureMaxSmallCatalogItemHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Max a column of small-catalog-items according to query' })
  @ApiOkResponse({ description: 'The column maximum has been found successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
