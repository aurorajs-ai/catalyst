/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureDrizzleRelationHostViewGridMultipleItemRepository } from '@app/fixture/relation-host-view-grid-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteRelationHostViewGridMultipleItemsService {
  constructor(
    private readonly repository: FixtureDrizzleRelationHostViewGridMultipleItemRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const relationHostViewGridMultipleItems = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (relationHostViewGridMultipleItems.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
