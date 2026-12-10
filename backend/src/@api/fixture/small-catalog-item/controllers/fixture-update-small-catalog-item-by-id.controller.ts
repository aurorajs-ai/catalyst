/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import {
  FixtureSmallCatalogItemDto,
  FixtureUpdateSmallCatalogItemByIdDto,
} from '@api/fixture/small-catalog-item/index.js';
import { FixtureUpdateSmallCatalogItemByIdHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-item/update')
@Auth('fixture.smallCatalogItem.update')
export class FixtureUpdateSmallCatalogItemByIdController {
  constructor(private readonly handler: FixtureUpdateSmallCatalogItemByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update small-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureSmallCatalogItemDto,
  })
  async main(
    @Body() payload: FixtureUpdateSmallCatalogItemByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
