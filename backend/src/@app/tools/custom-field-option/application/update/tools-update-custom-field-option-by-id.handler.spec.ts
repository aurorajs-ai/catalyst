import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option/index.js';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldOptionByIdHandler } from './tools-update-custom-field-option-by-id.handler.js';
import { ToolsUpdateCustomFieldOptionByIdService } from './tools-update-custom-field-option-by-id.service.js';

/**
 * Inmutabilidad de `code` tras la creación. Sin cita `@rule`: ninguna regla del
 * catálogo cubre este invariante — `BR-TOOLS-CUSTOM-FIELD-001` gobierna
 * `definition.key`, otro agregado. Documentarla queda como follow-up.
 *
 * Cubre además las dos piezas hand-written que la reconciliación de un regen
 * puede borrar sin avisar (y de hecho lo intentó): el guard de inmutabilidad de
 * `code`, que el template no conoce, y el cómputo del delta con
 * `Obj.diffAtomic` que exige HR-PERSISTENCE-001. Si cualquiera de las dos
 * desaparece, un test de aquí falla.
 */
describe('ToolsUpdateCustomFieldOptionByIdHandler', () => {
  const OPTION_ID = '66666666-6666-4666-8666-666666666666';
  const MISSING_ID = '77777777-7777-4777-8777-777777777777';
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';

  let handler: ToolsUpdateCustomFieldOptionByIdHandler;
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const i18nService = {
    assertActiveLocales: vi.fn(),
    computeTranslatedLocales: vi.fn(),
    computeSearchText: vi.fn(),
  };
  const eventEmitter = { emit: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const existingOption = {
    id: OPTION_ID,
    definitionId: DEFINITION_ID,
    code: 'red',
    labelI18n: { en: 'Red' },
    translatedLocales: ['en'],
    labelI18nSearchText: 'Red',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    i18nService.assertActiveLocales.mockResolvedValue(undefined);
    i18nService.computeTranslatedLocales.mockReturnValue([]);
    i18nService.computeSearchText.mockReturnValue('');
    findByIdService.main.mockResolvedValue({ ...existingOption });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateCustomFieldOptionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsUpdateCustomFieldOptionByIdService, useValue: updateByIdService },
        { provide: ToolsFindCustomFieldOptionByIdService, useValue: findByIdService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpdateCustomFieldOptionByIdHandler);
  });

  it('throws NotFoundException when the option does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: MISSING_ID, code: 'x' }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects a payload that changes the immutable code', async () => {
    await expect(
      handler.main({ id: OPTION_ID, code: 'red-changed' }, undefined, handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('throws the FULL translated-error body, statusCode included', async () => {
    // `toThrow(BadRequestException)` no basta: lo satisface cualquier cuerpo, incluido
    // un string plano. Y la forma del cuerpo es justamente lo que hace que el error
    // LLEGUE al usuario — sin `statusCode`, @nestjs/apollo no publica
    // `extensions.originalError` y el gate del frontend descarta el error, así que no
    // sale ningún toast. Sin la clave `translation`, el toast saldría en inglés crudo.
    const error = await handler
      .main({ id: OPTION_ID, code: 'red-changed' }, undefined, handlerMeta)
      .then(
        () => null,
        (thrown: unknown) => thrown as BadRequestException,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error?.getResponse()).toEqual({
      statusCode: 400,
      message:
        'ToolsCustomFieldOption.code is immutable after creation (attempted to change "red" to "red-changed")',
      translation: 'tools.error.customFieldOptionCodeImmutable',
      params: { code: 'red', attemptedCode: 'red-changed' },
    });
  });

  it('rejects the immutable code BEFORE validating locales or touching the i18n service', async () => {
    // El guard va delante del resto del cuerpo: un payload inválido no debe
    // consultar el catálogo de idiomas ni recalcular nada.
    await expect(
      handler.main(
        { id: OPTION_ID, code: 'red-changed', labelI18n: { en: 'Red' } },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(i18nService.assertActiveLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
  });

  it('recomputes labelI18nSearchText and translatedLocales when labelI18n changes', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Red Rojo');

    await handler.main(
      { id: OPTION_ID, code: 'red', labelI18n: { en: 'Red', es: 'Rojo' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      { en: 'Red', es: 'Rojo' },
      'labelI18n',
    );
    expect(i18nService.computeSearchText).toHaveBeenCalledWith({ en: 'Red', es: 'Rojo' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: OPTION_ID,
        labelI18nSearchText: 'Red Rojo',
        translatedLocales: ['en', 'es'],
      }),
      undefined,
      handlerMeta,
    );
  });

  it('persists the WHOLE i18n map, not just the changed locale (HR-PERSISTENCE-001)', async () => {
    // El delta se computa con `Obj.diffAtomic`, que trata el jsonb como una hoja
    // y emite el mapa completo. Con `Obj.diff` recursivo el delta llevaría solo
    // el fragmento cambiado (`{ es: 'Rojo' }`), que al persistir sustituye la
    // columna entera y borra `en` — pérdida silenciosa de datos. Este test falla
    // si alguien revierte a `Obj.diff`.
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Red Rojo');

    await handler.main(
      { id: OPTION_ID, labelI18n: { en: 'Red', es: 'Rojo' } },
      undefined,
      handlerMeta,
    );

    const [persisted] = updateByIdService.main.mock.calls[0];

    expect(persisted.labelI18n).toEqual({ en: 'Red', es: 'Rojo' });
  });

  it('rejects when labelI18n contains a locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        { id: OPTION_ID, code: 'red', labelI18n: { en: 'Red', de: 'Rot' } },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('does not touch the i18n service when the payload carries no labelI18n', async () => {
    await handler.main({ id: OPTION_ID, code: 'red' }, undefined, handlerMeta);

    expect(i18nService.assertActiveLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
  });
});
