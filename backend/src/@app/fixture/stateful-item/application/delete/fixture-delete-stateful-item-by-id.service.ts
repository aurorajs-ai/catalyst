/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/stateful-item.aurora.yaml
 */
import { FixtureDrizzleStatefulItemRepository } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureDeleteStatefulItemByIdService {
  constructor(private readonly repository: FixtureDrizzleStatefulItemRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const statefulItem = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(statefulItem.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
