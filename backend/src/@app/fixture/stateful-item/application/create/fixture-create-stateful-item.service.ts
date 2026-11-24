/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { FixtureCreateStatefulItemPayload } from '../fixture-stateful-item.payload-types.js';

@Injectable()
export class FixtureCreateStatefulItemService {
  constructor(private readonly repository: FixtureDrizzleStatefulItemRepository) {}

  async main(payload: FixtureCreateStatefulItemPayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
