/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 *
 * REFINED (judgment-day Round 1, issue 6) — the bulk create bypassed the i18n validation +
 * derived-column computation the SINGULAR `ToolsCreateCustomFieldDefinitionHandler` already
 * applies (design.md D3). Applied per-item so a bulk submission gets the exact same guarantees
 * as N individual creates: every item's `labelI18n` locales must be active system languages, and
 * `translatedLocales`/`searchText` are computed from it, never left to whatever the caller sent.
 */
import { ToolsCreateCustomFieldDefinitionInput } from '@api/graphql';
import { ToolsCreateCustomFieldDefinitionsService } from '@app/tools/custom-field-definition';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldDefinitionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldDefinitionsService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldDefinition.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldDefinitionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // design.md D3 — every item validated BEFORE any write, same as the singular handler.
    await Promise.all(payload.map((item) => this.i18nService.assertActiveLocales(item.labelI18N)));

    const enrichedPayload = payload.map((item) => ({
      ...item,
      translatedLocales: this.i18nService.computeTranslatedLocales(item.labelI18N),
      searchText: this.i18nService.computeSearchText(item.labelI18N),
    }));

    await this.createService.main(enrichedPayload, handlerMeta);

    return true;
  }
}
