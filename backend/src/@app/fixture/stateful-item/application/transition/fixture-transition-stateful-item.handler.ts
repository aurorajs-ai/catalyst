/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem, FixtureTransitionStatefulItemInput } from '@api/graphql.js';
import {
  FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
  FIXTURE_STATEFUL_ITEM_STATE_FIELD,
} from '@app/fixture/shared/index.js';
import { FixtureFindStatefulItemByIdService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureUpdateStatefulItemByIdService } from '@app/fixture/stateful-item/application/update/fixture-update-stateful-item-by-id.service.js';
import { fixtureSignStatefulItemPhotoUrl } from '@app/fixture/stateful-item/shared/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureTransitionStatefulItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    private readonly updateByIdService: FixtureUpdateStatefulItemByIdService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
  ) {}

  // Not decorated with @ApplySchema: the payload is not aggregate-shaped (`toStateId` is no field of
  // the aggregate) and `stateId` is readOnly, which the pipeline would reject.
  @EmitEvent('fixture.statefulItem.transitioned')
  async main(
    payload: FixtureTransitionStatefulItemInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
    // Only in-process callers (a consumer job, the e2e) can request an automatic transition, which
    // skips the role check: the mode is a trailing argument, never read from `payload`, and the
    // resolver and the controller never pass it, so an API caller always runs a manual,
    // role-checked transition whatever its body carries.
    options?: { isAutomatic?: boolean },
  ): Promise<FixtureStatefulItem> {
    const statefulItem = await this.findByIdService.main(payload.id, {}, handlerMeta);

    if (!statefulItem) {
      throw new NotFoundException(`FixtureStatefulItem with id: ${payload.id}, not found`);
    }

    // The port validates the edge against the STORED state and history is written in the same
    // transaction as the new `stateId`: the item changes only after the port accepts, and a
    // rejection rolls everything back.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const targetState = await this.transitioner.transition(
        FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
        FIXTURE_STATEFUL_ITEM_STATE_FIELD,
        payload.id,
        statefulItem.stateId,
        payload.toStateId,
        options?.isAutomatic ?? false,
        handlerMeta?.currentAccount ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.updateByIdService.main(
        { id: payload.id, stateId: targetState.id },
        undefined,
        txHandlerMeta,
      );
    });

    // The persisted `photo.url` is UNSIGNED: every read signs it, fail-closed.
    return fixtureSignStatefulItemPhotoUrl(
      await this.findByIdService.main(payload.id, {}, handlerMeta),
      this.signedUrl,
    );
  }
}
