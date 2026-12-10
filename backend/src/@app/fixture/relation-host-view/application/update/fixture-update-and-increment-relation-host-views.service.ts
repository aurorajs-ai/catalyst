/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureUpdateRelationHostViewsInput } from '@api/graphql.js';
import { FixtureDrizzleRelationHostViewRepository } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureUpdateAndIncrementRelationHostViewsService {
  constructor(private readonly repository: FixtureDrizzleRelationHostViewRepository) {}

  async main(
    payload: FixtureUpdateRelationHostViewsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateAndIncrement(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateAndIncrementOptions: handlerMeta?.repositoryOptions,
    });
  }
}
