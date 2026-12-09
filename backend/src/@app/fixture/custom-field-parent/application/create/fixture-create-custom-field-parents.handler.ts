/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCreateCustomFieldParentInput } from '@api/graphql.js';
import { FixtureCreateCustomFieldParentsService } from '@app/fixture/custom-field-parent/application/create/fixture-create-custom-field-parents.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import {
  ApplySchema,
  CoreGetContentLanguageObjectService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FixtureCreateCustomFieldParentsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateCustomFieldParentsService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
  ) {}

  @EmitEvent('fixture.customFieldParent.created', { returnInputPayload: true })
  @ApplySchema({ schema: FixtureCustomFieldParentFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateCustomFieldParentInput[],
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

    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to create FixtureCustomFieldParent translations',
      );

    await this.createService.main(basePayload, lang, handlerMeta);

    return true;
  }
}
