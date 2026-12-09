/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureDeleteStatefulItemByIdService } from '@app/fixture/stateful-item/application/delete/fixture-delete-stateful-item-by-id.service.js';
import { FixtureFindStatefulItemByIdService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureDeleteStatefulItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteStatefulItemByIdService,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
  ) {}

  @EmitEvent('fixture.statefulItem.deleted')
  @Format(FixtureStatefulItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureStatefulItem> {
    const statefulItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!statefulItem) {
      throw new NotFoundException(`FixtureStatefulItem with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return statefulItem;
  }
}
