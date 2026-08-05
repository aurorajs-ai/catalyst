import { ToolsFindCustomFieldOptionByIdService } from '@app/tools/custom-field-option';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldOptionHandler } from './tools-create-custom-field-option.handler';
import { ToolsCreateCustomFieldOptionService } from './tools-create-custom-field-option.service';

/** Covers design.md D3 (i18n-of-data) and the spec's label_i18n_search_text computation requirement. */
describe('ToolsCreateCustomFieldOptionHandler', () => {
  const OPTION_ID = '66666666-6666-4666-8666-666666666666';
  const DEFINITION_ID = '33333333-3333-4333-8333-333333333333';

  let handler: ToolsCreateCustomFieldOptionHandler;
  const createService = { main: jest.fn() };
  const findByIdService = { main: jest.fn() };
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
    i18nService.computeTranslatedLocales.mockReturnValue(['en', 'es']);
    i18nService.computeSearchText.mockReturnValue('Red Rojo');
    findByIdService.main.mockResolvedValue({ id: OPTION_ID, code: 'red' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldOptionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldOptionService, useValue: createService },
        { provide: ToolsFindCustomFieldOptionByIdService, useValue: findByIdService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldOptionHandler);
  });

  it('validates labelI18n locales and persists computed labelI18nSearchText + translatedLocales', async () => {
    const payload = {
      id: OPTION_ID,
      definitionId: DEFINITION_ID,
      code: 'red',
      labelI18n: { en: 'Red', es: 'Rojo' },
    };

    await handler.main(payload, handlerMeta);

    expect(i18nService.assertActiveLocales).toHaveBeenCalledWith(payload.labelI18n, 'labelI18n');
    expect(i18nService.computeSearchText).toHaveBeenCalledWith(payload.labelI18n);
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        translatedLocales: ['en', 'es'],
        labelI18nSearchText: 'Red Rojo',
      }),
      handlerMeta,
    );
  });

  it('rejects a labelI18n locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        {
          id: OPTION_ID,
          definitionId: DEFINITION_ID,
          code: 'red',
          labelI18n: { en: 'Red', de: 'Rot' },
        },
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
