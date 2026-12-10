/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import {
  FixtureLargeCatalogItemDto,
  FixtureUpdateLargeCatalogItemsDto,
} from '@api/fixture/large-catalog-item/index.js';
import { FixtureUpdateLargeCatalogItemsHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-items/update')
@Auth('fixture.largeCatalogItem.update')
export class FixtureUpdateLargeCatalogItemsController {
  constructor(private readonly handler: FixtureUpdateLargeCatalogItemsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update large-catalog-items' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureLargeCatalogItemDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateLargeCatalogItemsDto,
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
