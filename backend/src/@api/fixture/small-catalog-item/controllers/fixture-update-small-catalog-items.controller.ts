/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import {
  FixtureSmallCatalogItemDto,
  FixtureUpdateSmallCatalogItemsDto,
} from '@api/fixture/small-catalog-item/index.js';
import { FixtureUpdateSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-items/update')
@Auth('fixture.smallCatalogItem.update')
export class FixtureUpdateSmallCatalogItemsController {
  constructor(private readonly handler: FixtureUpdateSmallCatalogItemsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update small-catalog-items' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureSmallCatalogItemDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateSmallCatalogItemsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
