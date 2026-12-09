/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { FixtureUpdateStatefulItemByIdPayload } from '../fixture-stateful-item.payload-types.js';

@Injectable()
export class FixtureUpdateStatefulItemByIdService {
  constructor(private readonly repository: FixtureDrizzleStatefulItemRepository) {}

  async main(
    payload: FixtureUpdateStatefulItemByIdPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
