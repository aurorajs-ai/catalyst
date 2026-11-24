/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDeleteCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/delete/fixture-delete-custom-field-parent-by-id.service.js';
import { FixtureFindCustomFieldParentByIdService } from '@app/fixture/custom-field-parent/application/find/fixture-find-custom-field-parent-by-id.service.js';
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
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
export class FixtureDeleteCustomFieldParentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FixtureDeleteCustomFieldParentByIdService,
    private readonly findByIdService: FixtureFindCustomFieldParentByIdService,
    private readonly coreGetContentLanguageObjectService: CoreGetContentLanguageObjectService,
    private readonly coreGetFallbackLangService: CoreGetFallbackLangService,
  ) {}

  @EmitEvent('fixture.customFieldParent.deleted')
  @Format(FixtureCustomFieldParentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldParent> {
    const customFieldParent = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldParent) {
      throw new NotFoundException(`FixtureCustomFieldParent with id: ${id}, not found`);
    }

    // resolve the operation language from the Content-Language header (never the payload)
    const lang = await this.coreGetContentLanguageObjectService.get(
      handlerMeta?.meta?.contentLanguage as string,
    );

    if (!lang)
      throw new BadRequestException(
        'The Content-Language header is required to delete a FixtureCustomFieldParent translation',
      );

    // deleting the base (fallback) language cascades to the whole aggregate (design.md D7)
    const fallbackLang = await this.coreGetFallbackLangService.get<{ iso6392: string }>();
    const isFallbackLang = lang.iso6392 === fallbackLang?.iso6392;

    await this.deleteByIdService.main(id, lang, isFallbackLang, constraint, handlerMeta);

    return customFieldParent;
  }
}
