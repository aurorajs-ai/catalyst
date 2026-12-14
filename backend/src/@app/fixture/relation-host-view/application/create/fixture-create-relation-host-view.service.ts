/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureCreateRelationHostViewInput } from '@api/graphql.js';
import { FixtureDrizzleRelationHostViewRepository } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureCreateRelationHostViewService {
  constructor(private readonly repository: FixtureDrizzleRelationHostViewRepository) {}

  async main(
    payload: FixtureCreateRelationHostViewInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
