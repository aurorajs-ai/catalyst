import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldGroupByIdHandler } from './tools-update-custom-field-group-by-id.handler';
import { ToolsUpdateCustomFieldGroupByIdService } from './tools-update-custom-field-group-by-id.service';

/**
 * @rule BR-TOOLS-CUSTOM-FIELD-001 — code immutability after creation.
 * Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation).
 */
describe('ToolsUpdateCustomFieldGroupByIdHandler', () => {
  const GROUP_ID = '11111111-1111-4111-8111-111111111111';
  const MISSING_ID = '22222222-2222-4222-8222-222222222222';

  let handler: ToolsUpdateCustomFieldGroupByIdHandler;
  const updateByIdService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
  const i18nService = {
    assertActiveLocales: jest.fn(),
    computeTranslatedLocales: jest.fn(),
    computeSearchText: jest.fn(),
  };
  const eventEmitter = { emit: jest.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const existingGroup = {
    id: GROUP_ID,
    code: 'shipping',
    labelI18N: { en: 'Shipping' },
    translatedLocales: ['en'],
    searchText: 'Shipping',
    sort: null,
    icon: null,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    i18nService.assertActiveLocales.mockResolvedValue(undefined);
    i18nService.computeTranslatedLocales.mockReturnValue([]);
    i18nService.computeSearchText.mockReturnValue('');
    findByIdService.main.mockResolvedValue({ ...existingGroup });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateCustomFieldGroupByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsUpdateCustomFieldGroupByIdService, useValue: updateByIdService },
        { provide: ToolsFindCustomFieldGroupByIdService, useValue: findByIdService },
        { provide: ToolsCustomFieldI18nService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpdateCustomFieldGroupByIdHandler);
  });

  it('throws NotFoundException when the group does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: MISSING_ID, code: 'shipping' }, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects a payload that changes the immutable code', async () => {
    await expect(
      handler.main({ id: GROUP_ID, code: 'shipping-changed' }, undefined, handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows updating labelI18n without changing the code', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Shipping Envío');

    const result = await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18N: { en: 'Shipping', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith({ en: 'Shipping', es: 'Envío' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: GROUP_ID,
        labelI18N: { en: 'Shipping', es: 'Envío' },
        translatedLocales: ['en', 'es'],
        searchText: 'Shipping Envío',
      }),
      undefined,
      handlerMeta,
    );
    // The code itself is never part of the update payload — it stays untouched.
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('code');
    expect(result).toEqual(existingGroup);
  });

  // judgment-day Round 1, issue 5 — searchText was never recomputed on update.
  it('recomputes searchText when labelI18n changes', async () => {
    i18nService.computeSearchText.mockReturnValue('Shipping Envío');

    await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18N: { en: 'Shipping', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.computeSearchText).toHaveBeenCalledWith({ en: 'Shipping', es: 'Envío' });
  });

  it('rejects when labelI18n contains a locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        { id: GROUP_ID, code: 'shipping', labelI18N: { en: 'Shipping', de: 'Versand' } },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('does not touch translatedLocales/searchText when labelI18n is not part of the payload', async () => {
    await handler.main({ id: GROUP_ID, code: 'shipping', sort: 2 }, undefined, handlerMeta);

    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('translatedLocales');
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('searchText');
  });
});
