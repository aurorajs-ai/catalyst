import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group/index.js';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsUpdateCustomFieldGroupByIdHandler } from './tools-update-custom-field-group-by-id.handler.js';
import { ToolsUpdateCustomFieldGroupByIdService } from './tools-update-custom-field-group-by-id.service.js';

/**
 * Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation)
 * and the atomic-jsonb rule: the labelI18n map is persisted verbatim, never key-diffed.
 */
describe('ToolsUpdateCustomFieldGroupByIdHandler', () => {
  const GROUP_ID = '11111111-1111-4111-8111-111111111111';
  const MISSING_ID = '22222222-2222-4222-8222-222222222222';

  let handler: ToolsUpdateCustomFieldGroupByIdHandler;
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const i18nService = {
    assertActiveLocales: vi.fn(),
    computeTranslatedLocales: vi.fn(),
    computeSearchText: vi.fn(),
  };
  const eventEmitter = { emit: vi.fn() };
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
    vi.clearAllMocks();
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
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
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

  // Product decision (2026-07-19): the group code is UNIQUE but EDITABLE — all
  // persisted relations go by UUID and nothing resolves the group by code, so
  // renaming it is safe. Uniqueness stays enforced by the DB unique index.
  it('allows changing the code', async () => {
    await handler.main({ id: GROUP_ID, code: 'shipping-renamed' }, undefined, handlerMeta);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: GROUP_ID, code: 'shipping-renamed' }),
      undefined,
      handlerMeta,
    );
  });

  it('allows updating labelI18n without changing the code', async () => {
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Shipping Envío');

    const result = await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18n: { en: 'Shipping', es: 'Envío' } },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      { en: 'Shipping', es: 'Envío' },
      'labelI18n',
    );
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

  // Regression guard (fresh-context review): `labelI18n: undefined` (key PRESENT, value
  // undefined — as a programmatic caller could send) must be treated the same as absent.
  // The ORM drops the undefined key on persist, so recomputing translatedLocales/
  // labelI18nSearchText for it would desync the row from the (unchanged) labelI18n column.
  it('does not touch translatedLocales/labelI18nSearchText when labelI18n is explicitly undefined', async () => {
    await handler.main(
      { id: GROUP_ID, code: 'shipping', labelI18n: undefined, sort: 2 },
      undefined,
      handlerMeta,
    );

    expect(i18nService.assertActiveLocales).not.toHaveBeenCalled();
    expect(i18nService.computeTranslatedLocales).not.toHaveBeenCalled();
    expect(i18nService.computeSearchText).not.toHaveBeenCalled();
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('translatedLocales');
    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('labelI18nSearchText');
  });

  // remodel-custom-field-group-association — design.md D3: `entityTypes` is a GIN varchar[]
  // column. `Obj.diff` diffs arrays BY INDEX (verified against core-back's `Obj.diff`
  // implementation), so it must be pulled out of the diff and persisted VERBATIM, the exact
  // same escape hatch already used for `labelI18n` above. The spec's own scenario: a group
  // goes from `['IamTag', 'IamAccount']` to `['IamAccount']` and must persist exactly
  // `['IamAccount']`.
  it('persists the entityTypes array verbatim when an entity is removed (spec scenario)', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingGroup,
      entityTypes: ['IamTag', 'IamAccount'],
    });

    await handler.main(
      { id: GROUP_ID, code: 'shipping', entityTypes: ['IamAccount'] },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ entityTypes: ['IamAccount'] }),
      undefined,
      handlerMeta,
    );
  });

  // This is the scenario that ACTUALLY demonstrates the corruption `Obj.diff` alone would
  // cause: adding a second entity to a 1-element array. `Obj.diff` only walks the NEW array's
  // own indices, so unchanged index 0 is skipped and the diffed result becomes a SPARSE array
  // with a hole at index 0 (`[ <1 empty item>, 'IamAccount' ]`) instead of the full
  // `['IamTag', 'IamAccount']` — writing that to the GIN column would silently drop 'IamTag'
  // and corrupt the array with a null. Would fail (assert a hole) if entityTypes were left to
  // flow through `Obj.diff` unescaped.
  it('persists the full entityTypes array verbatim when an entity is added — would corrupt to a sparse array with a hole if left to Obj.diff', async () => {
    findByIdService.main.mockResolvedValue({
      ...existingGroup,
      entityTypes: ['IamTag'],
    });

    await handler.main(
      { id: GROUP_ID, code: 'shipping', entityTypes: ['IamTag', 'IamAccount'] },
      undefined,
      handlerMeta,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ entityTypes: ['IamTag', 'IamAccount'] }),
      undefined,
      handlerMeta,
    );
  });

  it('does not touch entityTypes when it is not part of the payload', async () => {
    await handler.main({ id: GROUP_ID, code: 'shipping', sort: 2 }, undefined, handlerMeta);

    expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('entityTypes');
  });
});
