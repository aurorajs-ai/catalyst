/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureRelationHostViewGridMultipleItem } from '@api/graphql.js';
import { FixtureDeleteRelationHostViewGridMultipleItemsService } from '@app/fixture/relation-host-view-grid-multiple-item/application/delete/fixture-delete-relation-host-view-grid-multiple-items.service.js';
import { FixtureGetRelationHostViewGridMultipleItemsService } from '@app/fixture/relation-host-view-grid-multiple-item/application/get/fixture-get-relation-host-view-grid-multiple-items.service.js';
import { FixtureRelationHostViewGridMultipleItemFieldSchema } from '@app/fixture/relation-host-view-grid-multiple-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteRelationHostViewGridMultipleItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FixtureDeleteRelationHostViewGridMultipleItemsService,
    private readonly getService: FixtureGetRelationHostViewGridMultipleItemsService,
  ) {}

  @EmitEvent('fixture.relationHostViewGridMultipleItem.deleted')
  @Format(FixtureRelationHostViewGridMultipleItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostViewGridMultipleItem[]> {
    const relationHostViewGridMultipleItems = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return relationHostViewGridMultipleItems;
  }
}
