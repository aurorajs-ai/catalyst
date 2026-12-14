/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import {
  FixtureCreateSmallCatalogItemDto,
  FixtureSmallCatalogItemDto,
} from '@api/fixture/small-catalog-item/index.js';
import { FixtureCreateSmallCatalogItemHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] small-catalog-item')
@Controller('fixture/small-catalog-item/create')
@Auth('fixture.smallCatalogItem.create')
export class FixtureCreateSmallCatalogItemController {
  constructor(private readonly handler: FixtureCreateSmallCatalogItemHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create small-catalog-item' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureSmallCatalogItemDto,
  })
  async main(
    @Body() payload: FixtureCreateSmallCatalogItemDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
