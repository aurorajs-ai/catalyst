/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCreateCountryInput } from '@api/graphql.js';
import { CommonCreateCountriesService } from '@app/common/country/application/create/common-create-countries.service.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import {
  ApplySchema,
  CoreGetContentLanguageObjectService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonCreateCountriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: CommonCreateCountriesService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
  ) {}

  @EmitEvent('common.country.created', { returnInputPayload: true })
  @ApplySchema({ schema: CommonCountryFieldSchema, operation: 'create' })
  async main(payload: CommonCreateCountryInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to create CommonCountry translations',
      );

    await this.createService.main(payload, lang, handlerMeta);

    return true;
  }
}
