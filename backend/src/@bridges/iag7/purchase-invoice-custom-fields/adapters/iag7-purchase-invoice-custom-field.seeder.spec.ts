import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { IAG7_LOCATOR_CUSTOM_FIELD_KEY } from '@app/iag7/btp/index.js';
import {
  IAG7_AGENCY_CODE_CUSTOM_FIELD_KEY,
  IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS,
  IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
  IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS,
  IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
} from '@app/iag7/purchase-invoice/index.js';
import { TOOLS_CUSTOM_FIELD_SEEDER } from '@bridges/tools/custom-field/index.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceCustomFieldSeeder } from './iag7-purchase-invoice-custom-field.seeder.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('the purchase invoice custom field declarations', () => {
  it('put agencyCode (TEXT) in a group attached to the invoice header only', () => {
    expect(IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP.entityTypes).toEqual([
      'BusinessPartnerPortalPurchaseInvoiceHeader',
    ]);
    expect(IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS).toHaveLength(1);
    expect(IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS[0]).toMatchObject({
      key: 'agencyCode',
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      groupId: IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP.id,
      required: false,
    });
    expect(IAG7_AGENCY_CODE_CUSTOM_FIELD_KEY).toBe('agencyCode');
  });

  it('put locator (TEXT) in a group attached to the invoice line only', () => {
    expect(IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP.entityTypes).toEqual([
      'BusinessPartnerPortalPurchaseInvoicePosition',
    ]);
    expect(IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS).toHaveLength(1);
    expect(IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS[0]).toMatchObject({
      key: IAG7_LOCATOR_CUSTOM_FIELD_KEY,
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      groupId: IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP.id,
      required: false,
    });
    expect(IAG7_LOCATOR_CUSTOM_FIELD_KEY).toBe('locator');
  });

  it('give both groups and both definitions literal, different uuids and en/es labels', () => {
    const labelled = [
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
      ...IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS,
      ...IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS,
    ];
    const ids = labelled.map(({ id }) => id);

    for (const id of ids) expect(id).toMatch(UUID);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of labelled) {
      expect(item.labelI18n).toEqual({ en: expect.any(String), es: expect.any(String) });
    }
  });
});

describe('Iag7PurchaseInvoiceCustomFieldSeeder', () => {
  const seeder = { seedGroup: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    seeder.seedGroup.mockResolvedValue(true);
  });

  const build = async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        Iag7PurchaseInvoiceCustomFieldSeeder,
        { provide: TOOLS_CUSTOM_FIELD_SEEDER, useValue: seeder },
      ],
    }).compile();

    return moduleRef.get(Iag7PurchaseInvoiceCustomFieldSeeder);
  };

  it('seeds each group with its own definitions, and only those', async () => {
    const seedOnBoot = await build();

    await seedOnBoot.onApplicationBootstrap();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(2);
    expect(seeder.seedGroup).toHaveBeenCalledWith(
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS,
    );
    expect(seeder.seedGroup).toHaveBeenCalledWith(
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS,
    );
  });

  it('still seeds the line group when the header group fails, and logs the failure', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    seeder.seedGroup.mockImplementation(async (group: { id: string }) => {
      if (group.id === IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP.id) {
        throw new Error('header down');
      }
      return true;
    });
    const seedOnBoot = await build();

    await expect(seedOnBoot.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(String(logError.mock.calls[0]![0])).toContain('header down');
    logError.mockRestore();
  });

  it('still seeds the header group when the line group fails, and logs the failure', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    seeder.seedGroup.mockImplementation(async (group: { id: string }) => {
      if (group.id === IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP.id) {
        throw new Error('line down');
      }
      return true;
    });
    const seedOnBoot = await build();

    await expect(seedOnBoot.onApplicationBootstrap()).resolves.toBeUndefined();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(String(logError.mock.calls[0]![0])).toContain('line down');
    logError.mockRestore();
  });
});
