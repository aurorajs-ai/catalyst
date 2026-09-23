/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 */
import { FixtureCreateCustomFieldParentInput, FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureCreateCustomFieldParentService } from '@app/fixture/custom-field-parent/application/create/fixture-create-custom-field-parent.service.js';
import { FixtureFindCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/find/fixture-find-custom-field-parent-by-id.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import {
  ApplySchema,
  CoreAddI18nConstraintService,
  CoreGetContentLanguageObjectService,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FixtureCustomFieldParentCustomFieldValueService } from '../custom-field-value/fixture-custom-field-parent-custom-field-value.service.js';

@Injectable()
export class FixtureCreateCustomFieldParentHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FixtureCreateCustomFieldParentService,
    private readonly findByIdService: FixtureFindCustomFieldParentByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
    private readonly customFieldValueService: FixtureCustomFieldParentCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('fixture.customFieldParent.created')
  @ApplySchema({ schema: FixtureCustomFieldParentFieldSchema, operation: 'create' })
  async main(
    payload: FixtureCreateCustomFieldParentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent> {
    const { customFieldValues, ...basePayload } = payload;
    const customFieldParentExistingBase = await this.findByIdService.main(
      payload.id,
      {},
      handlerMeta,
    );
    const writePlan = customFieldParentExistingBase
      ? await this.customFieldValueService.buildWritePlan(customFieldValues, 'update', payload.id)
      : await this.customFieldValueService.buildWritePlan(customFieldValues, 'create');

    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to create a FixtureCustomFieldParent translation',
      );

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.createService.main(basePayload, lang, txHandlerMeta);
      await this.customFieldValueService.applyWritePlan(payload.id, writePlan, tx);
    });

    // re-add the i18n join so the just-written companion row comes back on the response
    // (design.md D5) — an empty constraint would leave the translated fields undefined
    const i18nConstraint = await this.coreAddI18nConstraintService.add(
      {},
      'customFieldParentI18n',
      lang.iso6392,
    );

    return await this.findByIdService.main(payload.id, i18nConstraint, handlerMeta);
  }
}
