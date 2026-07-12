import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldDefinitionsHandler } from './tools-create-custom-field-definitions.handler';
import { ToolsCreateCustomFieldDefinitionsService } from './tools-create-custom-field-definitions.service';

/**
 * judgment-day Round 1, issue 6 — the bulk create bypassed the per-item i18n validation +
 * derived-column computation (design.md D3) the singular handler already applies.
 */
const DEFINITION_ID_1 = '33333333-3333-4333-8333-333333333333';
const DEFINITION_ID_2 = '44444444-4444-4444-8444-444444444444';
const GROUP_ID = '55555555-5555-4555-8555-555555555555';

interface DefinitionItemOverrides {
  id?: string;
  labelI18N?: Record<string, string>;
}

describe('ToolsCreateCustomFieldDefinitionsHandler', () => {
  let handler: ToolsCreateCustomFieldDefinitionsHandler;
  const createService = { main: jest.fn() };
  const i18nService = {
    assertActiveLocales: jest.fn(),
    computeTranslatedLocales: jest.fn(),
    computeSearchText: jest.fn(),
  };
  const eventEmitter = { emit: jest.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  const buildItem = (overrides: DefinitionItemOverrides) => ({
    id: DEFINITION_ID_1,
    key: 'notes',
    groupId: GROUP_ID,
    type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
    required: false,
    searchable: false,
    filterable: false,
    ...overrides,
  });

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
        ToolsCreateCustomFieldDefinitionsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldDefinitionsService, useValue: createService },
        { provide: ToolsCustomFieldI18nService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldDefinitionsHandler);
  });

  it('validates every item locale and persists computed translatedLocales/searchText per item', async () => {
    const payload = [
      buildItem({ id: DEFINITION_ID_1, labelI18N: { en: 'Notes', es: 'Notas' } }),
      buildItem({ id: DEFINITION_ID_2, labelI18N: { en: 'Status' } }),
    ];

    await handler.main(payload, handlerMeta);

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload[0].labelI18N);
    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload[1].labelI18N);
    expect(createService.main).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: DEFINITION_ID_1,
          translatedLocales: ['en', 'es'],
          searchText: 'Notes Notas',
        }),
        expect.objectContaining({
          id: DEFINITION_ID_2,
          translatedLocales: ['en'],
          searchText: 'Status',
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
          buildItem({ id: DEFINITION_ID_1, labelI18N: { en: 'Notes' } }),
          buildItem({ id: DEFINITION_ID_2, labelI18N: { de: 'Status' } }),
        ],
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
