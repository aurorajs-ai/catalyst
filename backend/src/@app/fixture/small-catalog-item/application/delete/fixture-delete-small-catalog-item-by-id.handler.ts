/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureDeleteSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/delete/fixture-delete-small-catalog-item-by-id.service.js';
import { FixtureFindSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/find/fixture-find-small-catalog-item-by-id.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteSmallCatalogItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteSmallCatalogItemByIdService,
    private readonly findByIdService: FixtureFindSmallCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.smallCatalogItem.deleted')
  @Format(FixtureSmallCatalogItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!smallCatalogItem) {
      throw new NotFoundException(`FixtureSmallCatalogItem with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return smallCatalogItem;
  }
}
