/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCustomFieldChild, FixtureUpdateCustomFieldChildByIdInput } from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureUpdateCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/update/fixture-update-custom-field-child-by-id.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FixtureCustomFieldChildCustomFieldValueService } from '../custom-field-value/fixture-custom-field-child-custom-field-value.service.js';

@Injectable()
export class FixtureUpdateCustomFieldChildByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateCustomFieldChildByIdService,
    private readonly findByIdService: FixtureFindCustomFieldChildByIdService,
    private readonly customFieldValueService: FixtureCustomFieldChildCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('fixture.customFieldChild.updated')
  @ApplySchema({ schema: FixtureCustomFieldChildFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateCustomFieldChildByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    const { customFieldValues, ...basePayload } = payload;
    const writePlan = await this.customFieldValueService.buildWritePlan(
      customFieldValues,
      'update',
      payload.id,
    );

    const customFieldChild = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldChild) {
      throw new NotFoundException(`FixtureCustomFieldChild with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    // basePayload (customFieldValues already stripped) — the relation is
    // never a column the parent's own diff/update path should ever see.
    const dataToUpdate = Obj.diffAtomic(basePayload, customFieldChild);
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        constraint,
        txHandlerMeta,
      );
      await this.customFieldValueService.applyWritePlan(payload.id, writePlan, tx);
    });

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
