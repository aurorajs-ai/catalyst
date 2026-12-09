/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureCreateStatefulItemInput, FixtureStatefulItem } from '@api/graphql.js';
import {
  FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
  FIXTURE_STATEFUL_ITEM_STATE_FIELD,
} from '@app/fixture/shared/index.js';
import { FixtureCreateStatefulItemService } from '@app/fixture/stateful-item/application/create/fixture-create-stateful-item.service.js';
import { FixtureFindStatefulItemByIdService } from '@app/fixture/stateful-item/application/find/fixture-find-stateful-item-by-id.service.js';
import { FixtureStatefulItemFieldSchema } from '@app/fixture/stateful-item/domain/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateStatefulItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateStatefulItemService,
    private readonly findByIdService: FixtureFindStatefulItemByIdService,
    // #region customizations
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    // #endregion
  ) {}

  @EmitEvent('fixture.statefulItem.created')
  @ApplySchema({ schema: FixtureStatefulItemFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateStatefulItemInput,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<FixtureStatefulItem> {
    // #region customizations
    // `stateId` is readOnly, so the client cannot send it: the item enters the machine and the
    // initial state it gets back is persisted with the row, in the transaction that also holds the
    // history row. `enter` runs first, so a rejected entry leaves no item behind.
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const initialState = await this.transitioner.enter(
        FIXTURE_STATEFUL_ITEM_ENTITY_TYPE,
        FIXTURE_STATEFUL_ITEM_STATE_FIELD,
        payload.id,
        handlerMeta?.currentAccount ?? null,
        txHandlerMeta.repositoryOptions!,
      );

      await this.createService.main({ ...payload, stateId: initialState.id }, txHandlerMeta);
    });
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
