/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 */
import { FixtureCustomFieldParent, FixtureUpdateCustomFieldParentByIdInput } from '@api/graphql.js';
import { FixtureFindCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/find/fixture-find-custom-field-parent-by-id.service.js';
import { FixtureUpdateCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/update/fixture-update-custom-field-parent-by-id.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import {
  ApplySchema,
  CoreAddI18nConstraintService,
  CoreGetContentLanguageObjectService,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { FixtureCustomFieldParentCustomFieldValueService } from '../custom-field-value/fixture-custom-field-parent-custom-field-value.service.js';

@Injectable()
export class FixtureUpdateCustomFieldParentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FixtureUpdateCustomFieldParentByIdService,
    private readonly findByIdService: FixtureFindCustomFieldParentByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
    private readonly customFieldValueService: FixtureCustomFieldParentCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('fixture.customFieldParent.updated')
  @ApplySchema({ schema: FixtureCustomFieldParentFieldSchema, operation: 'update' })
  async main(
    payload: FixtureUpdateCustomFieldParentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent> {
    const { customFieldValues, ...basePayload } = payload;
    const customFieldParent = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldParent) {
      throw new NotFoundException(`FixtureCustomFieldParent with id: ${payload.id}, not found`);
    }

    const writePlan = await this.customFieldValueService.buildWritePlan(
      customFieldValues,
      'update',
      payload.id,
    );

    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to update a FixtureCustomFieldParent translation',
      );

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.updateByIdService.main(basePayload, lang, constraint, txHandlerMeta);
      await this.customFieldValueService.applyWritePlan(payload.id, writePlan, tx);
    });

    // re-add the i18n join so the just-written companion row comes back on the response
    // (design.md D5) — an empty/untouched constraint would leave the translated fields undefined
    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'customFieldParentI18n',
      lang.iso6392,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
