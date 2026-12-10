/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem, FixtureUpdateSmallCatalogItemByIdInput } from '@api/graphql.js';
import { FixtureFindSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/find/fixture-find-small-catalog-item-by-id.service.js';
import { FixtureUpdateSmallCatalogItemByIdService } from '@app/fixture/small-catalog-item/application/update/fixture-update-small-catalog-item-by-id.service.js';
import { FixtureSmallCatalogItemFieldSchema } from '@app/fixture/small-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateSmallCatalogItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateSmallCatalogItemByIdService,
    private readonly findByIdService: FixtureFindSmallCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.smallCatalogItem.updated')
  @ApplySchema({ schema: FixtureSmallCatalogItemFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateSmallCatalogItemByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureSmallCatalogItem> {
    const smallCatalogItem = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!smallCatalogItem) {
      throw new NotFoundException(`FixtureSmallCatalogItem with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, smallCatalogItem);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
