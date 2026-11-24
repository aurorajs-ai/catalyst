/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonDeleteCountryByIdService } from '@app/common/country/application/delete/common-delete-country-by-id.service.js';
import { CommonFindCountryByIdService } from '@app/common/country/application/find/common-find-country-by-id.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  CoreGetContentLanguageObjectService,
  CoreGetFallbackLangService,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonDeleteCountryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: CommonDeleteCountryByIdService,
    private readonly findByIdService: CommonFindCountryByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreGetFallbackLangService: CoreGetFallbackLangService,
  ) {}

  @EmitEvent('common.country.deleted')
  @Format(CommonCountryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonCountry> {
    const country = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!country) {
      throw new NotFoundException(`CommonCountry with id: ${id}, not found`);
    }

    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to delete a CommonCountry translation',
      );

    // deleting the base (fallback) language cascades to the whole aggregate (design.md D7)
    const fallbackLang = await this.coreGetFallbackLangService.get<{ iso6392: string }>();
    const isFallbackLang = lang.iso6392 === fallbackLang?.iso6392;

    await this.deleteByIdService.main(id, lang, isFallbackLang, constraint, handlerMeta);

    return country;
  }
}
