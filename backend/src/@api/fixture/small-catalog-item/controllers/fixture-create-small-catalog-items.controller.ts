/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import {
  FixtureCreateSmallCatalogItemDto,
  FixtureSmallCatalogItemDto,
} from '@api/fixture/small-catalog-item/index.js';
import { FixtureCreateSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-items/create')
@Auth('fixture.smallCatalogItem.create')
export class FixtureCreateSmallCatalogItemsController {
  constructor(private readonly handler: FixtureCreateSmallCatalogItemsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create small-catalog-items in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureSmallCatalogItemDto],
  })
  @ApiBody({ type: [FixtureCreateSmallCatalogItemDto] })
  async main(
    @Body() payload: FixtureCreateSmallCatalogItemDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
