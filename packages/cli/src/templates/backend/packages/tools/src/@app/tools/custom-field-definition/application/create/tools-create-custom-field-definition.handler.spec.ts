import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { ToolsFindCustomFieldDefinitionByIdService } from '@app/tools/custom-field-definition/index.js';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldDefinitionHandler } from './tools-create-custom-field-definition.handler.js';
import { ToolsCreateCustomFieldDefinitionService } from './tools-create-custom-field-definition.service.js';

/** Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation). */
describe('ToolsCreateCustomFieldDefinitionHandler', () => {
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';
  const GROUP_ID = '55555555-5555-4555-8555-555555555555';

  let handler: ToolsCreateCustomFieldDefinitionHandler;
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const i18nService = {
    assertActiveLocales: vi.fn(),
    computeTranslatedLocales: vi.fn(),
    computeSearchText: vi.fn(),
  };
  const eventEmitter = { emit: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();
    i18nService.assertActiveLocales.mockResolvedValue(undefined);
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue(
      'Preferred contact method Método de contacto preferido',
    );
    findByIdService.main.mockResolvedValue({ id: DEFINITION_ID, key: 'preferred_contact_method' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldDefinitionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldDefinitionService, useValue: createService },
        { provide: ToolsFindCustomFieldDefinitionByIdService, useValue: findByIdService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldDefinitionHandler);
  });

  it('validates labelI18n locales and persists computed translatedLocales', async () => {
    const payload = {
      id: DEFINITION_ID,
      key: 'preferred_contact_method',
      groupId: GROUP_ID,
      labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      required: false,
      searchable: false,
      filterable: false,
    };

    await handler.main(payload, handlerMeta);

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload.labelI18n, 'labelI18n');
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ translatedLocales: ['en', 'es'] }),
      handlerMeta,
    );
  });

  // judgment-day Round 1, issue 5 — searchText was never computed for group/definition.
  it('computes and persists searchText from labelI18n', async () => {
    const payload = {
      id: DEFINITION_ID,
      key: 'preferred_contact_method',
      groupId: GROUP_ID,
      labelI18n: { en: 'Preferred contact method', es: 'Método de contacto preferido' },
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      required: false,
      searchable: false,
      filterable: false,
    };

    await handler.main(payload, handlerMeta);

    expect(i18nService.computeSearchText).toHaveBeenCalledWith(payload.labelI18n);
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        labelI18nSearchText: 'Preferred contact method Método de contacto preferido',
      }),
      handlerMeta,
    );
  });

  it('rejects a labelI18n locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        {
          id: DEFINITION_ID,
          key: 'preferred_contact_method',
          groupId: GROUP_ID,
          labelI18n: { en: 'Preferred contact method', de: 'Bevorzugte Kontaktmethode' },
          type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
          required: false,
          searchable: false,
          filterable: false,
        },
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
