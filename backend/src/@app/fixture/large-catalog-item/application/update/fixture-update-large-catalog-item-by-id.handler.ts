/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem, FixtureUpdateLargeCatalogItemByIdInput } from '@api/graphql.js';
import { FixtureFindLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/find/fixture-find-large-catalog-item-by-id.service.js';
import { FixtureUpdateLargeCatalogItemByIdService } from '@app/fixture/large-catalog-item/application/update/fixture-update-large-catalog-item-by-id.service.js';
import { FixtureLargeCatalogItemFieldSchema } from '@app/fixture/large-catalog-item/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateLargeCatalogItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateLargeCatalogItemByIdService,
    private readonly findByIdService: FixtureFindLargeCatalogItemByIdService,
  ) {}

  @EmitEvent('fixture.largeCatalogItem.updated')
  @ApplySchema({ schema: FixtureLargeCatalogItemFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateLargeCatalogItemByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureLargeCatalogItem> {
    const largeCatalogItem = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!largeCatalogItem) {
      throw new NotFoundException(`FixtureLargeCatalogItem with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, largeCatalogItem);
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
