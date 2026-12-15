/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem, FixtureUpdateStatefulItemByIdInput } from '@api/graphql.js';
import { FixtureFindStatefulItemByIdService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureUpdateStatefulItemByIdService } from '@app/fixture/stateful-item/application/update/fixture-update-stateful-item-by-id.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import { fixtureSignStatefulItemPhotoUrl } from '@app/fixture/stateful-item/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpdateStatefulItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateStatefulItemByIdService,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    // #region customizations
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
    // #endregion
  ) {}

  @EmitEvent('fixture.statefulItem.updated')
  @ApplySchema({ schema: FixtureStatefulItemFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateStatefulItemByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureStatefulItem> {
    const statefulItem = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!statefulItem) {
      throw new NotFoundException(`FixtureStatefulItem with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, statefulItem);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    const updatedStatefulItem = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    // #region customizations
    // The persisted `photo.url` is UNSIGNED: every read signs it, fail-closed.
    return fixtureSignStatefulItemPhotoUrl(updatedStatefulItem, this.signedUrl);
    // #endregion
  }
}
