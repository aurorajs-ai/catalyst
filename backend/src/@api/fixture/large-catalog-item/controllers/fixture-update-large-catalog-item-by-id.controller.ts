/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import {
  FixtureLargeCatalogItemDto,
  FixtureUpdateLargeCatalogItemByIdDto,
} from '@api/fixture/large-catalog-item/index.js';
import { FixtureUpdateLargeCatalogItemByIdHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-item/update')
@Auth('fixture.largeCatalogItem.update')
export class FixtureUpdateLargeCatalogItemByIdController {
  constructor(private readonly handler: FixtureUpdateLargeCatalogItemByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update large-catalog-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureLargeCatalogItemDto,
  })
  async main(
    @Body() payload: FixtureUpdateLargeCatalogItemByIdDto,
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
