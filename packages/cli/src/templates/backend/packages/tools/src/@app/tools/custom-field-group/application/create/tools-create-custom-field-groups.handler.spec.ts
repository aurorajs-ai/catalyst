import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldGroupsHandler } from './tools-create-custom-field-groups.handler.js';
import { ToolsCreateCustomFieldGroupsService } from './tools-create-custom-field-groups.service.js';

/**
 * judgment-day Round 1, issue 6 — the bulk create bypassed the per-item i18n validation +
 * derived-column computation (design.md D3) the singular handler already applies.
 */
const GROUP_ID_1 = '11111111-1111-4111-8111-111111111111';
const GROUP_ID_2 = '22222222-2222-4222-8222-222222222222';

describe('ToolsCreateCustomFieldGroupsHandler', () => {
  let handler: ToolsCreateCustomFieldGroupsHandler;
  const createService = { main: vi.fn() };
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
    i18nService.computeTranslatedLocales.mockImplementation((labelI18n?: Record<string, string>) =>
      labelI18n ? Object.keys(labelI18n) : [],
    );
    i18nService.computeSearchText.mockImplementation((labelI18n?: Record<string, string>) =>
      labelI18n ? Object.values(labelI18n).join(' ') : '',
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldGroupsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldGroupsService, useValue: createService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldGroupsHandler);
  });

  it('validates every item locale and persists computed translatedLocales/searchText per item', async () => {
    const payload = [
      {
        id: GROUP_ID_1,
        code: 'shipping',
        labelI18n: { en: 'Shipping', es: 'Envío' },
        isTab: false,
      },
      { id: GROUP_ID_2, code: 'billing', labelI18n: { en: 'Billing' }, isTab: false },
    ];

    await handler.main(payload, handlerMeta);

    // Validated ONCE over the union of every item's labelI18n — not per item — to avoid
    // re-fetching the active-language list N times.
    expect(i18nService.assertActiveLocales).toHaveBeenCalledTimes(1);
    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(
      { en: 'Billing', es: 'Envío' },
      'labelI18n',
    );
    expect(createService.main).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: GROUP_ID_1,
          translatedLocales: ['en', 'es'],
          labelI18nSearchText: 'Shipping Envío',
        }),
        expect.objectContaining({
          id: GROUP_ID_2,
          translatedLocales: ['en'],
          labelI18nSearchText: 'Billing',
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
          { id: GROUP_ID_1, code: 'shipping', labelI18n: { en: 'Shipping' }, isTab: false },
          { id: GROUP_ID_2, code: 'billing', labelI18n: { de: 'Rechnung' }, isTab: false },
        ],
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
