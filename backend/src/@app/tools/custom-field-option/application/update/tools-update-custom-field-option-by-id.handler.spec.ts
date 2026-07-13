import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldOptionByIdHandler } from './tools-update-custom-field-option-by-id.handler';
import { ToolsUpdateCustomFieldOptionByIdService } from './tools-update-custom-field-option-by-id.service';

/**
 * @rule BR-TOOLS-CUSTOM-FIELD-001 — code immutability after creation.
 * Covers design.md D3 (i18n-of-data) and the spec's search_text recomputation requirement.
 */
describe('ToolsUpdateCustomFieldOptionByIdHandler', () => {
  const OPTION_ID = '66666666-6666-4666-8666-666666666666';
  const MISSING_ID = '77777777-7777-4777-8777-777777777777';
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';

  let handler: ToolsUpdateCustomFieldOptionByIdHandler;
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const i18nService = {
    assertActiveLocales: jest.fn(),
    computeTranslatedLocales: jest.fn(),
    computeSearchText: jest.fn(),
  };
  const eventEmitter = { emit: jest.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const existingOption = {
    id: OPTION_ID,
    definitionId: DEFINITION_ID,
    code: 'red',
    labelI18N: { en: 'Red' },
    translatedLocales: ['en'],
    searchText: 'Red',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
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
        { provide: ToolsCustomFieldI18nService, useValue: i18nService },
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

  it('recomputes searchText and translatedLocales when labelI18n changes', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Red Rojo');

    await handler.main(
      { id: OPTION_ID, code: 'red', labelI18N: { en: 'Red', es: 'Rojo' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.computeSearchText).toHaveBeenCalledWith({ en: 'Red', es: 'Rojo' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: OPTION_ID,
        searchText: 'Red Rojo',
        translatedLocales: ['en', 'es'],
      }),
      undefined,
      handlerMeta,
    );
  });

  it('rejects when labelI18n contains a locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        { id: OPTION_ID, code: 'red', labelI18N: { en: 'Red', de: 'Rot' } },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
