/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupInput } from '@api/graphql';
import { ToolsCreateCustomFieldGroupsService } from '@app/tools/custom-field-group';
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group/domain';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupsService,
    private readonly i18nService: ToolsCustomFieldI18nService,
  ) {}

  @EmitEvent('tools.customFieldGroup.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldGroupFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // #region customizations — embedded i18n: validate every item's locale keys
    // against the active system-language list ONCE, over the union of every item's
    // labelI18n, before any insert — avoids re-fetching the active-language list per item.
    // Error granularity is unchanged: the thrown message names the invalid locale, not the item.
    await this.i18nService.assertActiveLocales(
      Object.assign({}, ...payload.map((item) => item.labelI18n ?? {})),
    );
    // #endregion

    await this.createService.main(
      payload.map((item) => {
        // #region customizations — embedded i18n: derived columns via the shared service
        const i18nRecompute = {
          labelI18nSearchText: this.i18nService.computeSearchText(item.labelI18n),
          translatedLocales: this.i18nService.computeTranslatedLocales(item.labelI18n),
        };
        // #endregion

        return { ...item, ...i18nRecompute };
      }),
      handlerMeta,
    );

    return true;
  }
}
