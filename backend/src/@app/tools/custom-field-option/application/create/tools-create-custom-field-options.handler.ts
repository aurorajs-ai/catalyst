/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCreateCustomFieldOptionInput } from '@api/graphql';
import { ToolsCreateCustomFieldOptionsService } from '@app/tools/custom-field-option';
import { ToolsCustomFieldOptionFieldSchema } from '@app/tools/custom-field-option/domain';
import {
  ApplySchema,
  CoreI18nEmbeddedService,
  EmitEvent,
  HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldOptionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldOptionsService,
    private readonly i18nService: CoreI18nEmbeddedService,
  ) {}

  @EmitEvent('tools.customFieldOption.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldOptionFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldOptionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // El bulk create se saltaba en su día la validación i18n que el handler
    // singular sí aplicaba (hallazgo de judgment-day sobre `add-custom-fields`,
    // ronda 1): una creación masiva ha de dar exactamente las mismas garantías
    // que N creaciones individuales. Se valida sobre la UNIÓN de los mapas para
    // no consultar el catálogo de idiomas una vez por elemento.
    await this.i18nService.assertActiveLocales(
      payload.reduce((acc, item) => Object.assign(acc, item.labelI18n ?? {}), {}),
      'labelI18n',
    );

    await this.createService.main(
      payload.map((item) => {
        const i18nRecompute = {
          labelI18nSearchText: this.i18nService.computeSearchText(item.labelI18n),
          translatedLocales: [
            ...new Set([...this.i18nService.computeTranslatedLocales(item.labelI18n)]),
          ],
        };

        return { ...item, ...i18nRecompute };
      }),
      handlerMeta,
    );

    return true;
  }
}
