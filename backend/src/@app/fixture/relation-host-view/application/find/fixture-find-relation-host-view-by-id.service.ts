/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureDrizzleRelationHostViewRepository } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindRelationHostViewByIdService {
  constructor(private readonly repository: FixtureDrizzleRelationHostViewRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureRelationHostView> {
    const relationHostView = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return relationHostView;
  }
}
