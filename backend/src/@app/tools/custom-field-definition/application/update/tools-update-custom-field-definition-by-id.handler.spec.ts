import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/index.js';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldDefinitionByIdHandler } from './tools-update-custom-field-definition-by-id.handler.js';
import { ToolsUpdateCustomFieldDefinitionByIdService } from './tools-update-custom-field-definition-by-id.service.js';

/**
 * @rule BR-TOOLS-CUSTOM-FIELD-001 — key immutability after creation.
 * Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation).
 */
describe('ToolsUpdateCustomFieldDefinitionByIdHandler', () => {
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';
  const MISSING_ID = '44444444-4444-4444-8444-444444444444';

  let handler: ToolsUpdateCustomFieldDefinitionByIdHandler;
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const i18nService = {
    assertActiveLocales: vi.fn(),
    computeTranslatedLocales: vi.fn(),
    computeSearchText: vi.fn(),
  };
  const eventEmitter = { emit: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const existingDefinition = {
    id: DEFINITION_ID,
    key: 'preferred_contact_method',
    groupId: '55555555-5555-4555-8555-555555555555',
    labelI18n: { en: 'Preferred contact method' },
    translatedLocales: ['en'],
    type: 'TEXT',
    required: false,
    searchable: false,
    filterable: false,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    i18nService.assertActiveLocales.mockResolvedValue(undefined);
    i18nService.computeTranslatedLocales.mockReturnValue([]);
    i18nService.computeSearchText.mockReturnValue('');
    findByIdService.main.mockResolvedValue({ ...existingDefinition });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateCustomFieldDefinitionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsUpdateCustomFieldDefinitionByIdService, useValue: updateByIdService },
        { provide: ToolsFindCustomFieldDefinitionByIdService, useValue: findByIdService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpdateCustomFieldDefinitionByIdHandler);
  });

  it('throws NotFoundException when the definition does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: MISSING_ID, key: 'x' }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects a payload that changes the immutable key', async () => {
    const error = await handler
      .main({ id: DEFINITION_ID, key: 'preferred_contact_method_changed' }, undefined, handlerMeta)
      .then(
        () => null,
        (rejected: unknown) => rejected,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    // Object body, never a plain string: the Apollo ErrorLink resolves the toast copy from this
    // translation key. A string body ships an untranslated message — that exact regression reached
    // main on 2026-07-23, so this assertion is what keeps the translated pipeline wired.
    // `statusCode` es parte del contrato, no un detalle: sin él, @nestjs/apollo no
    // publica `extensions.originalError` y el gate del frontend descarta el error, de
    // modo que NO sale ningún toast (peor que un mensaje sin traducir).
    expect((error as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      message:
        'ToolsCustomFieldDefinition.key is immutable after creation (attempted to change "preferred_contact_method" to "preferred_contact_method_changed")',
      translation: 'tools.error.customFieldDefinitionKeyImmutable',
      params: {
        key: 'preferred_contact_method',
        attemptedKey: 'preferred_contact_method_changed',
      },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('proceeds when the payload omits the key entirely', async () => {
    await handler.main({ id: DEFINITION_ID, required: true }, undefined, handlerMeta);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: DEFINITION_ID, required: true }),
      undefined,
      handlerMeta,
    );
  });

  it('allows updating labelI18n without changing the key', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue(
      'Preferred contact method Método de contacto preferido',
    );

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      {
        en: 'Preferred contact method',
        es: 'Método de contacto preferido',
      },
      'labelI18n',
    );
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DEFINITION_ID,
        translatedLocales: ['en', 'es'],
        labelI18nSearchText: 'Preferred contact method Método de contacto preferido',
      }),
      undefined,
      handlerMeta,
    );
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('key');
  });

  // Regression — data-loss bug found live (2026-07-19): Obj.diff key-diffs the jsonb map,
  // and the partial result REPLACES the whole column on persist, silently dropping every
  // unchanged locale. The map is an atomic value — mirrors
  // ToolsUpdateCustomFieldGroupByIdHandler's equivalent spec.
  it('persists the payload labelI18n map verbatim when a locale is removed', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingDefinition,
      labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      translatedLocales: ['en', 'es'],
      labelI18nSearchText: 'Preferred contact method Método de contacto preferido',
    });
    i18nService.computeTranslatedLocales.mockReturnValue(['en']);
    i18nService.computeSearchText.mockReturnValue('Preferred contact method');

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18n: { en: 'Preferred contact method' },
      },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        labelI18n: { en: 'Preferred contact method' },
        translatedLocales: ['en'],
        labelI18nSearchText: 'Preferred contact method',
      }),
      undefined,
      handlerMeta,
    );
  });

  // Same root cause, edit direction: changing ONE locale must persist the FULL map, not
  // only the changed key.
  it('persists unchanged locales when another locale is edited', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingDefinition,
      labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      translatedLocales: ['en', 'es'],
      labelI18nSearchText: 'Preferred contact method Método de contacto preferido',
    });
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue(
      'Preferred contact method v2 Método de contacto preferido',
    );

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18n: { en: 'Preferred contact method v2', es: 'Método de contacto preferido' },
      },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        labelI18n: { en: 'Preferred contact method v2', es: 'Método de contacto preferido' },
      }),
      undefined,
      handlerMeta,
    );
  });

  // judgment-day Round 1, issue 5 — searchText was never recomputed on update.
  it('recomputes searchText when labelI18n changes', async () => {
    i18nService.computeSearchText.mockReturnValue(
      'Preferred contact method Método de contacto preferido',
    );

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      },
      undefined,
      handlerMeta,
    );

    expect(i18nService.computeSearchText).toHaveBeenCalledWith({
      en: 'Preferred contact method',
      es: 'Método de contacto preferido',
    });
  });

  it('rejects when labelI18n contains a locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        {
          id: DEFINITION_ID,
          key: 'preferred_contact_method',
          labelI18n: { en: 'Preferred contact method', de: 'Bevorzugte Kontaktmethode' },
        },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('does not touch translatedLocales/labelI18nSearchText when labelI18n is not part of the payload', async () => {
    await handler.main(
      { id: DEFINITION_ID, key: 'preferred_contact_method', required: true },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).not.toHaveBeenCalled();
    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('translatedLocales');
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('labelI18nSearchText');
  });

  // Regression guard (fresh-context review): `labelI18n: undefined` (key PRESENT, value
  // undefined — as a programmatic caller could send) must be treated the same as absent.
  // The ORM drops the undefined key on persist, so recomputing translatedLocales/
  // labelI18nSearchText for it would desync the row from the (unchanged) labelI18n column.
  it('does not touch translatedLocales/labelI18nSearchText when labelI18n is explicitly undefined', async () => {
    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18n: undefined,
        required: true,
      },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).not.toHaveBeenCalled();
    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('translatedLocales');
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('labelI18nSearchText');
  });
});
