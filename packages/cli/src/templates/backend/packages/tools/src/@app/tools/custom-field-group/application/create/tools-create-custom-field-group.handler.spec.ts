import { ToolsFindCustomFieldGroupByIdService } from '@app/tools/custom-field-group/index.js';
import { CoreI18nEmbeddedService } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { ToolsCreateCustomFieldGroupHandler } from './tools-create-custom-field-group.handler.js';
import { ToolsCreateCustomFieldGroupService } from './tools-create-custom-field-group.service.js';

/** Covers design.md D3 (i18n-of-data: active-locale validation + translatedLocales computation). */
describe('ToolsCreateCustomFieldGroupHandler', () => {
  const GROUP_ID = '11111111-1111-4111-8111-111111111111';

  let handler: ToolsCreateCustomFieldGroupHandler;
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
    i18nService.computeSearchText.mockReturnValue('Shipping Envío');
    findByIdService.main.mockResolvedValue({ id: GROUP_ID, code: 'shipping' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateCustomFieldGroupHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateCustomFieldGroupService, useValue: createService },
        { provide: ToolsFindCustomFieldGroupByIdService, useValue: findByIdService },
        { provide: CoreI18nEmbeddedService, useValue: i18nService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateCustomFieldGroupHandler);
  });

  it('validates labelI18n locales and persists computed translatedLocales', async () => {
    const payload = {
      id: GROUP_ID,
      code: 'shipping',
      labelI18n: { en: 'Shipping', es: 'Envío' },
      isTab: false,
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
      id: GROUP_ID,
      code: 'shipping',
      labelI18n: { en: 'Shipping', es: 'Envío' },
      isTab: false,
    };

    await handler.main(payload, handlerMeta);

    expect(i18nService.computeSearchText).toHaveBeenCalledWith(payload.labelI18n);
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ labelI18nSearchText: 'Shipping Envío' }),
      handlerMeta,
    );
  });

  it('rejects a labelI18n locale outside the active list', async () => {
    i18nService.assertActiveLocales.mockRejectedValue(new BadRequestException('inactive locale'));

    await expect(
      handler.main(
        {
          id: GROUP_ID,
          code: 'shipping',
          labelI18n: { en: 'Shipping', de: 'Versand' },
          isTab: false,
        },
        handlerMeta,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
