import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldGroupByIdHandler } from './tools-update-custom-field-group-by-id.handler';
import { ToolsUpdateCustomFieldGroupByIdService } from './tools-update-custom-field-group-by-id.service';

/**
 * @rule BR-TOOLS-CUSTOM-FIELD-001 — code immutability after creation.
 * Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation)
 * and the atomic-jsonb rule: the labelI18n map is persisted verbatim, never key-diffed.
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
    labelI18n: { en: 'Shipping' },
    translatedLocales: ['en'],
    labelI18nSearchText: 'Shipping',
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
      { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith({ en: 'Shipping', es: 'Envío' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: GROUP_ID,
        labelI18n: { en: 'Shipping', es: 'Envío' },
        translatedLocales: ['en', 'es'],
        labelI18nSearchText: 'Shipping Envío',
      }),
      undefined,
      handlerMeta,
    );
    // The code itself is never part of the update payload — it stays untouched.
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('code');
    expect(result).toEqual(existingGroup);
  });

  // Regression — data-loss bug found live (2026-07-19): Obj.diff key-diffs the
  // jsonb map, and the partial result REPLACES the whole column on persist,
  // silently dropping every unchanged locale. The map is an atomic value.
  it('persists the payload labelI18n map verbatim when a locale is removed', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingGroup,
      labelI18n: { en: 'Shipping', es: 'Envío' },
      translatedLocales: ['en', 'es'],
      labelI18nSearchText: 'Shipping Envío',
    });
    i18nService.computeTranslatedLocales.mockReturnValue(['en']);
    i18nService.computeSearchText.mockReturnValue('Shipping');

    await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping' } },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        labelI18n: { en: 'Shipping' },
        translatedLocales: ['en'],
        labelI18nSearchText: 'Shipping',
      }),
      undefined,
      handlerMeta,
    );
  });

  // Same root cause, edit direction: changing ONE locale must persist the FULL
  // map, not only the changed key.
  it('persists unchanged locales when another locale is edited', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingGroup,
      labelI18n: { en: 'Shipping', es: 'Envío' },
      translatedLocales: ['en', 'es'],
      labelI18nSearchText: 'Shipping Envío',
    });
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Shipping v2 Envío');

    await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping v2', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ labelI18n: { en: 'Shipping v2', es: 'Envío' } }),
      undefined,
      handlerMeta,
    );
  });

  // judgment-day Round 1, issue 5 — searchText was never recomputed on update.
  it('recomputes labelI18nSearchText when labelI18n changes', async () => {
    i18nService.computeSearchText.mockReturnValue('Shipping Envío');

    await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.computeSearchText).toHaveBeenCalledWith({ en: 'Shipping', es: 'Envío' });
  });

  it('rejects when labelI18n contains a locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping', de: 'Versand' } },
        undefined,
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('does not touch translatedLocales/labelI18nSearchText when labelI18n is not part of the payload', async () => {
    await handler.main({ id: GROUP_ID, code: 'shipping', sort: 2 }, undefined, handlerMeta);

    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('translatedLocales');
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('labelI18nSearchText');
  });
});
