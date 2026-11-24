/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCreateCustomFieldChildInput,
  FixtureCustomFieldChild,
  FixtureUpdateCustomFieldChildByIdInput,
} from '@api/graphql.js';
import { FixtureFindCustomFieldChildByIdService } from '@app/fixture/custom-field-child/application/find/fixture-find-custom-field-child-by-id.service.js';
import { FixtureUpsertCustomFieldChildService } from '@app/fixture/custom-field-child/application/upsert/fixture-upsert-custom-field-child.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureUpsertCustomFieldChildHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: FixtureUpsertCustomFieldChildService,
    private readonly findByIdService: FixtureFindCustomFieldChildByIdService,
  ) {}

  @EmitEvent('fixture.customFieldChild.upserted')
  @ApplySchema({ schema: FixtureCustomFieldChildFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateCustomFieldChildByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    if (Array.isArray(payload.customFieldValues) && payload.customFieldValues.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message:
          'Upsert does not accept custom field values — use the generated create/update instead',
        translation: 'tools.error.customFieldValueBulkNotAllowed',
      });
    }
    const { customFieldValues, ...basePayload } = payload;

    await this.upsertService.main(basePayload as FixtureCreateCustomFieldChildInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
