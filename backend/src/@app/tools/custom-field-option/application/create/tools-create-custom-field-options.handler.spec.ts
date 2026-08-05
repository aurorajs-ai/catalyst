import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldOptionsHandler } from './tools-create-custom-field-options.handler';
import { ToolsCreateCustomFieldOptionsService } from './tools-create-custom-field-options.service';

/**
 * judgment-day Round 1, issue 6 — el bulk create se saltaba la validación i18n +
 * el cómputo de columnas derivadas (design.md D3) que el handler singular sí
 * aplicaba.
 *
 * Tras la convergencia al servicio de framework la validación se hace UNA sola
 * vez sobre la UNIÓN de los mapas, no una por elemento: el catálogo de idiomas
 * no cambia entre elementos del mismo lote, así que N consultas serían N-1 de
 * más. Las garantías son idénticas — un locale inactivo en cualquier elemento
 * aparece en la unión y tumba el lote completo antes de escribir.
 */
const OPTION_ID_1 = '66666666-6666-4666-8666-666666666666';
const OPTION_ID_2 = '77777777-7777-4777-8777-777777777777';
const DEFINITION_ID = '88888888-8888-4888-8888-888888888888';

describe('ToolsCreateCustomFieldOptionsHandler', () => {
  let handler: ToolsCreateCustomFieldOptionsHandler;
  const createService = { main: jest.fn() };
  const i18nService = {
    assertActiveLocales: jest.fn(),
    computeTranslatedLocales: jest.fn(),
    computeSearchText: jest.fn(),
  };
  const eventEmitter = { emit: jest.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    i18nService.assertActiveLocales.mockResolvedValue(undefined);
    i18nService.computeTranslatedLocales.mockImplementation((labelI18n?: Record<string, string>) =>
      labelI18n ? Object.keys(labelI18n) : [],
    );
    i18nService.computeSearchText.mockImplementation((labelI18n?: Record<string, string>) =>
      labelI18n ? Object.values(labelI18n).join(' ') : '',
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldOptionsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldOptionsService, useValue: createService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldOptionsHandler);
  });

  it('validates the union of every item locale ONCE and persists derived columns per item', async () => {
    const payload = [
      {
        id: OPTION_ID_1,
        definitionId: DEFINITION_ID,
        code: 'red',
        labelI18n: { en: 'Red', es: 'Rojo' },
      },
      { id: OPTION_ID_2, definitionId: DEFINITION_ID, code: 'blue', labelI18n: { en: 'Blue' } },
    ];

    await handler.main(payload, handlerMeta);

    // Una sola consulta al catálogo, sobre la unión de los dos mapas.
    expect(i18nService.assertActiveLocales).toHaveBeenCalledTimes(1);
    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      { en: 'Blue', es: 'Rojo' },
      'labelI18n',
    );
    // Las columnas derivadas siguen siendo POR ELEMENTO.
    expect(createService.main).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: OPTION_ID_1,
          translatedLocales: ['en', 'es'],
          labelI18nSearchText: 'Red Rojo',
        }),
        expect.objectContaining({
          id: OPTION_ID_2,
          translatedLocales: ['en'],
          labelI18nSearchText: 'Blue',
        }),
      ],
      handlerMeta,
    );
  });

  it('rejects the WHOLE batch when any item has a locale outside the active list — before any write', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        [
          { id: OPTION_ID_1, definitionId: DEFINITION_ID, code: 'red', labelI18n: { en: 'Red' } },
          { id: OPTION_ID_2, definitionId: DEFINITION_ID, code: 'blue', labelI18n: { de: 'Blau' } },
        ],
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('includes a locale that appears in only ONE item in the validated union', async () => {
    // El locale inactivo puede estar en cualquier elemento: si la unión se
    // construyera mal (p. ej. quedándose con el primer mapa), un `de` en el
    // segundo elemento se colaría sin validar.
    await handler.main(
      [
        { id: OPTION_ID_1, definitionId: DEFINITION_ID, code: 'red', labelI18n: { en: 'Red' } },
        { id: OPTION_ID_2, definitionId: DEFINITION_ID, code: 'blue', labelI18n: { de: 'Blau' } },
      ],
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      expect.objectContaining({ en: 'Red', de: 'Blau' }),
      'labelI18n',
    );
  });
});
