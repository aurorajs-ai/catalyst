/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureCreateRelationHostViewGridMultipleItemInput } from '@api/graphql.js';
import { FixtureDrizzleRelationHostViewGridMultipleItemRepository } from '@app/fixture/relation-host-view-grid-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateRelationHostViewGridMultipleItemsService {
  constructor(
    private readonly repository: FixtureDrizzleRelationHostViewGridMultipleItemRepository,
  ) {}

  async main(
    payload: FixtureCreateRelationHostViewGridMultipleItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
