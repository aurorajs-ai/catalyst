/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCreateCustomFieldChildInput } from '@api/graphql.js';
import { FixtureCreateCustomFieldChildrenService } from '@app/fixture/custom-field-child/application/create/fixture-create-custom-field-children.service.js';
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateCustomFieldChildrenHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateCustomFieldChildrenService,
  ) {}

  @EmitEvent('fixture.customFieldChild.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureCustomFieldChildFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateCustomFieldChildInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const invalidItem = payload.find(
      (item) => Array.isArray(item.customFieldValues) && item.customFieldValues.length > 0,
    );
    if (invalidItem) {
      throw new BadRequestException({
        statusCode: 400,
        message:
          'Bulk create does not accept custom field values — use the generated create instead',
        translation: 'tools.error.customFieldValueBulkNotAllowed',
      });
    }
    const basePayload = payload.map(({ customFieldValues, ...item }) => item);

    await this.createService.main(basePayload, handlerMeta);

    return true;
  }
}
