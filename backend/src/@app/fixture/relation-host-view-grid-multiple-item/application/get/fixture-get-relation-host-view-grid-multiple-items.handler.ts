/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureRelationHostViewGridMultipleItem } from '@api/graphql.js';
import { FixtureGetRelationHostViewGridMultipleItemsService } from '@app/fixture/relation-host-view-grid-multiple-item/application/get/fixture-get-relation-host-view-grid-multiple-items.service.js';
import { FixtureRelationHostViewGridMultipleItemFieldSchema } from '@app/fixture/relation-host-view-grid-multiple-item/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureGetRelationHostViewGridMultipleItemsHandler {
  constructor(private readonly getService: FixtureGetRelationHostViewGridMultipleItemsService) {}

  @Format(FixtureRelationHostViewGridMultipleItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostViewGridMultipleItem[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
