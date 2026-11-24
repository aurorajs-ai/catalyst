/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonUpdateCountryByIdInput } from '@api/graphql.js';
import { CommonFindCountryByIdService } from '@app/common/country/application/find/common-find-country-by-id.service.js';
import { CommonUpdateCountryByIdService } from '@app/common/country/application/update/common-update-country-by-id.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  ApplySchema,
  CoreAddI18nConstraintService,
  CoreGetContentLanguageObjectService,
  EmitEvent,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateCountryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: CommonUpdateCountryByIdService,
    private readonly findByIdService: CommonFindCountryByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @EmitEvent('common.country.updated')
  @ApplySchema({ schema: CommonCountryFieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateCountryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry> {
    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to update a CommonCountry translation',
      );

    await this.updateByIdService.main(payload, lang, constraint, handlerMeta);

    // re-add the i18n join so the just-written companion row comes back on the response
    // (design.md D5) — an empty/untouched constraint would leave the translated fields undefined
    constraint = await this.coreAddI18nConstraintService.add(
      constraint,
      'countryI18n',
      lang.iso6392,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
