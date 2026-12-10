/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import {
  FixtureCreateLargeCatalogItemDto,
  FixtureLargeCatalogItemDto,
} from '@api/fixture/large-catalog-item/index.js';
import { FixtureCreateLargeCatalogItemsHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-items/create')
@Auth('fixture.largeCatalogItem.create')
export class FixtureCreateLargeCatalogItemsController {
  constructor(private readonly handler: FixtureCreateLargeCatalogItemsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create large-catalog-items in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureLargeCatalogItemDto],
  })
  @ApiBody({ type: [FixtureCreateLargeCatalogItemDto] })
  async main(
    @Body() payload: FixtureCreateLargeCatalogItemDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
