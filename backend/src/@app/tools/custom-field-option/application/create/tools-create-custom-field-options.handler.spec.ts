import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldOptionsHandler } from './tools-create-custom-field-options.handler';
import { ToolsCreateCustomFieldOptionsService } from './tools-create-custom-field-options.service';

/**
 * judgment-day Round 1, issue 6 — the bulk create bypassed the per-item i18n validation +
 * derived-column computation (design.md D3) the singular handler already applies.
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
    i18nService.computeTranslatedLocales.mockImplementation((labelI18N?: Record<string, string>) =>
      labelI18N ? Object.keys(labelI18N) : [],
    );
    i18nService.computeSearchText.mockImplementation((labelI18N?: Record<string, string>) =>
      labelI18N ? Object.values(labelI18N).join(' ') : '',
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldOptionsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldOptionsService, useValue: createService },
        { provide: ToolsCustomFieldI18nService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldOptionsHandler);
  });

  it('validates every item locale and persists computed translatedLocales/searchText per item', async () => {
    const payload = [
      { id: OPTION_ID_1, definitionId: DEFINITION_ID, code: 'red', labelI18N: { en: 'Red', es: 'Rojo' } },
      { id: OPTION_ID_2, definitionId: DEFINITION_ID, code: 'blue', labelI18N: { en: 'Blue' } },
    ];

    await handler.main(payload, handlerMeta);

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload[0].labelI18N);
    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload[1].labelI18N);
    expect(createService.main).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: OPTION_ID_1,
          translatedLocales: ['en', 'es'],
          searchText: 'Red Rojo',
        }),
        expect.objectContaining({
          id: OPTION_ID_2,
          translatedLocales: ['en'],
          searchText: 'Blue',
        }),
      ],
      handlerMeta,
    );
  });

  it('rejects the WHOLE batch when any item has a locale outside the active list — before any write', async () => {
    i18nService.assertActiveLocales
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        [
          { id: OPTION_ID_1, definitionId: DEFINITION_ID, code: 'red', labelI18N: { en: 'Red' } },
          { id: OPTION_ID_2, definitionId: DEFINITION_ID, code: 'blue', labelI18N: { de: 'Blau' } },
        ],
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
