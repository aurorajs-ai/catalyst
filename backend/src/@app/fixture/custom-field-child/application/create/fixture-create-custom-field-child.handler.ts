/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-child.aurora.yaml
 */
import { FixtureCreateCustomFieldChildInput, FixtureCustomFieldChild } from '@api/graphql.js';
import { FixtureCreateCustomFieldChildService } from '@app/fixture/custom-field-child/application/create/fixture-create-custom-field-child.service.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FixtureCustomFieldChildCustomFieldValueService } from '../custom-field-value/fixture-custom-field-child-custom-field-value.service.js';

@Injectable()
export class FixtureCreateCustomFieldChildHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateCustomFieldChildService,
    private readonly findByIdService: FixtureFindCustomFieldChildByIdService,
    private readonly customFieldValueService: FixtureCustomFieldChildCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('fixture.customFieldChild.created')
  @ApplySchema({ schema: FixtureCustomFieldChildFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateCustomFieldChildInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    const { customFieldValues, ...basePayload } = payload;
    const writePlan = await this.customFieldValueService.buildWritePlan(
      customFieldValues,
      'create',
    );

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.createService.main(basePayload, txHandlerMeta);
      await this.customFieldValueService.applyWritePlan(payload.id, writePlan, tx);
    });

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
