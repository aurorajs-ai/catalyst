/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureDeleteLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/delete/fixture-delete-large-catalog-items.service.js';
import { FixtureGetLargeCatalogItemsService } from '@app/fixture/large-catalog-item/application/get/fixture-get-large-catalog-items.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteLargeCatalogItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteLargeCatalogItemsService,
    private readonly getService: FixtureGetLargeCatalogItemsService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.deleted')
  @Format(FixtureLargeCatalogItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const largeCatalogItems = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return largeCatalogItems;
  }
}
