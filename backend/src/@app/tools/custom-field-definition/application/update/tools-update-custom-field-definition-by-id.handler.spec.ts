import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldDefinitionByIdHandler } from './tools-update-custom-field-definition-by-id.handler';
import { ToolsUpdateCustomFieldDefinitionByIdService } from './tools-update-custom-field-definition-by-id.service';

/**
 * @rule BR-TOOLS-CUSTOM-FIELD-001 — key immutability after creation.
 * Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation).
 */
describe('ToolsUpdateCustomFieldDefinitionByIdHandler', () => {
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';
  const MISSING_ID = '44444444-4444-4444-8444-444444444444';

  let handler: ToolsUpdateCustomFieldDefinitionByIdHandler;
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const i18nService = {
    assertActiveLocales: jest.fn(),
    computeTranslatedLocales: jest.fn(),
    computeSearchText: jest.fn(),
  };
  const eventEmitter = { emit: jest.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const existingDefinition = {
    id: DEFINITION_ID,
    key: 'preferred_contact_method',
    groupId: '55555555-5555-4555-8555-555555555555',
    labelI18N: { en: 'Preferred contact method' },
    translatedLocales: ['en'],
    type: 'TEXT',
    required: false,
    searchable: false,
    filterable: false,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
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
        { provide: ToolsCustomFieldI18nService, useValue: i18nService },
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
    await expect(
      handler.main(
        { id: DEFINITION_ID, key: 'preferred_contact_method_changed' },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows updating labelI18n without changing the key', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Preferred contact method Método de contacto preferido');

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18N: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith({
      en: 'Preferred contact method',
      es: 'Método de contacto preferido',
    });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DEFINITION_ID,
        translatedLocales: ['en', 'es'],
        searchText: 'Preferred contact method Método de contacto preferido',
      }),
      undefined,
      handlerMeta,
    );
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('key');
  });

  // judgment-day Round 1, issue 5 — searchText was never recomputed on update.
  it('recomputes searchText when labelI18n changes', async () => {
    i18nService.computeSearchText.mockReturnValue('Preferred contact method Método de contacto preferido');

    await handler.main(
      {
        id: DEFINITION_ID,
        key: 'preferred_contact_method',
        labelI18N: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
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
          labelI18N: { en: 'Preferred contact method', de: 'Bevorzugte Kontaktmethode' },
        },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
