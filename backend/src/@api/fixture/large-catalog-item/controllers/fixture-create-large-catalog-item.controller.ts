/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import {
  FixtureCreateLargeCatalogItemDto,
  FixtureLargeCatalogItemDto,
} from '@api/fixture/large-catalog-item/index.js';
import { FixtureCreateLargeCatalogItemHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] large-catalog-item')
@Controller('fixture/large-catalog-item/create')
@Auth('fixture.largeCatalogItem.create')
export class FixtureCreateLargeCatalogItemController {
  constructor(private readonly handler: FixtureCreateLargeCatalogItemHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create large-catalog-item' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureLargeCatalogItemDto,
  })
  async main(
    @Body() payload: FixtureCreateLargeCatalogItemDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
