/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldOption, ToolsUpdateCustomFieldOptionByIdInput } from '@api/graphql';
import {
  ToolsFindCustomFieldOptionByIdService,
  ToolsUpdateCustomFieldOptionByIdService,
} from '@app/tools/custom-field-option';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldOptionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldOptionByIdService,
    private readonly findByIdService: ToolsFindCustomFieldOptionByIdService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldOption.updated')
  @ApplySchema(ToolsCustomFieldOptionFieldSchema)
  async main(
    payload: ToolsUpdateCustomFieldOptionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldOption> {
    const customFieldOption = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldOption) {
      throw new NotFoundException(`ToolsCustomFieldOption with id: ${payload.id}, not found`);
    }

    // @rule BR-TOOLS-CUSTOM-FIELD-001 — code is the machine identifier, fixed at creation.
    if (payload.code !== undefined && payload.code !== customFieldOption.code) {
      throw new BadRequestException('ToolsCustomFieldOption.code is immutable after creation');
    }

    // design.md D3 — labelI18n locale keys must be active system languages.
    await this.i18nService.assertActiveLocales(payload.labelI18N);

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customFieldOption);

    if (payload.labelI18N !== undefined) {
      // `labelI18N` no longer needs restoring by hand: `Obj.diffAtomic` emits the
      // whole jsonb map, so a full-column replace can no longer drop a locale.
      // These two are derived from it and are never taken from the payload.
      dataToUpdate['translatedLocales'] = this.i18nService.computeTranslatedLocales(
        payload.labelI18N,
      );
      // spec `custom-fields` — search_text recomputed whenever an option's labels change.
      dataToUpdate['searchText'] = this.i18nService.computeSearchText(payload.labelI18N);
    }

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
