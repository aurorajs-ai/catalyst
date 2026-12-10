/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureDeleteLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/delete/fixture-delete-large-catalog-item-by-id.service.js';
import { FixtureFindLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/find/fixture-find-large-catalog-item-by-id.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteLargeCatalogItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteLargeCatalogItemByIdService,
    private readonly findByIdService: FixtureFindLargeCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.deleted')
  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    const largeCatalogItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!largeCatalogItem) {
      throw new NotFoundException(`FixtureLargeCatalogItem with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return largeCatalogItem;
  }
}
