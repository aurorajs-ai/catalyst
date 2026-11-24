/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonCreateCountryInput } from '@api/graphql.js';
import { CommonCreateCountryService } from '@app/common/country/application/create/common-create-country.service.js';
import { CommonFindCountryByIdService } from '@app/common/country/application/find/common-find-country-by-id.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  ApplySchema,
  CoreAddI18nConstraintService,
  CoreGetContentLanguageObjectService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateCountryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateCountryService,
    private readonly findByIdService: CommonFindCountryByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @EmitEvent('common.country.created')
  @ApplySchema({ schema: CommonCountryFieldSchema, operation: 'create' })
  async main(payload: CommonCreateCountryInput, handlerMeta?: HandlerMeta): Promise<CommonCountry> {
    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to create a CommonCountry translation',
      );

    await this.createService.main(payload, lang, handlerMeta);

    // re-add the i18n join so the just-written companion row comes back on the response
    // (design.md D5) — an empty constraint would leave the translated fields undefined
    const i18nConstraint = await this.coreAddI18nConstraintService.add(
      {},
      'countryI18n',
      lang.iso6392,
    );

    return await this.findByIdService.main(payload.id, i18nConstraint, handlerMeta);
  }
}
