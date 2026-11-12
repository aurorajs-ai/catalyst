import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { keyValues, permissions } from './business-partner-portal.seed.js';

describe('business-partner-portal seed key-values', () => {
  const entryOf = (key: string) => keyValues.find((keyValue) => keyValue.key === key);

  it('seeds every key of BusinessPartnerKeysEnum', () => {
    const seededKeys = keyValues.map((keyValue) => keyValue.key as string);

    for (const key of Object.values(BusinessPartnerKeysEnum)) {
      expect(seededKeys).toContain(key);
    }
  });

  it('keeps every key-value id and key unique', () => {
    expect(new Set(keyValues.map((keyValue) => keyValue.id)).size).toBe(keyValues.length);
    expect(new Set(keyValues.map((keyValue) => keyValue.key)).size).toBe(keyValues.length);
  });

  describe('step 1 key', () => {
    it('seeds the document extraction model as a STRING holding the measured Haiku model', () => {
      expect(entryOf('businessPartnerPortal.documentExtraction.model')).toMatchObject({
        type: ToolsKeyValueTypeEnum.STRING,
        value: 'claude-haiku-5-5',
        isCached: true,
        isActive: true,
        description: expect.stringContaining('model'),
      });
    });

    it('is reachable through its enum member', () => {
      expect(
        entryOf(BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL),
      ).toBeDefined();
    });
  });

  describe('step 2 keys', () => {
    it('seeds no threshold key: the doubt comes from the code check and the model, not from a confidence', () => {
      for (const key of [
        'businessPartnerPortal.documentExtraction.discardThreshold',
        'businessPartnerPortal.documentExtraction.doubtThreshold',
        'businessPartnerPortal.extractionStepTwo.confidenceThreshold',
      ]) {
        expect(entryOf(key)).toBeUndefined();
      }
      expect(JSON.stringify(Object.keys(BusinessPartnerKeysEnum))).not.toContain('THRESHOLD_');
    });

    it('seeds the model as a STRING', () => {
      expect(entryOf('businessPartnerPortal.extractionStepTwo.model')).toMatchObject({
        type: ToolsKeyValueTypeEnum.STRING,
        value: 'claude-sonnet-5-5',
        isActive: true,
        description: expect.stringContaining('model'),
      });
    });

    it('seeds the batch mode as a BOOLEAN seeded "false", the text the key-value parser reads as false', () => {
      expect(entryOf('businessPartnerPortal.extractionStepTwo.batchMode')).toMatchObject({
        type: ToolsKeyValueTypeEnum.BOOLEAN,
        value: 'false',
        isActive: true,
        description: expect.stringContaining('Batches'),
      });
    });

    it('is reachable through the enum members, not only through literal keys', () => {
      expect(
        entryOf(BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_MODEL),
      ).toBeDefined();
      expect(
        entryOf(BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE),
      ).toBeDefined();
    });
  });

  describe('supplier name tie-break keys', () => {
    it.each([
      ['businessPartnerPortal.identification.supplierNameMatch.threshold', '0.8'],
      ['businessPartnerPortal.identification.supplierNameMatch.margin', '0.3'],
    ])('seeds %s as a cached NUMBER with its default %s', (key, value) => {
      expect(entryOf(key)).toMatchObject({
        type: ToolsKeyValueTypeEnum.NUMBER,
        value,
        isCached: true,
        isActive: true,
      });
    });
  });

  describe('processing timeout key', () => {
    it('seeds the timeout in minutes as a NUMBER with no value: the sweep reads 60 when it has none', () => {
      expect(entryOf('businessPartnerPortal.processing.timeoutMinutes')).toMatchObject({
        type: ToolsKeyValueTypeEnum.NUMBER,
        value: null,
        isActive: true,
        description: expect.stringContaining('minutes'),
      });
    });

    it('is reachable through its enum member', () => {
      expect(
        entryOf(BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_PROCESSING_TIMEOUT_MINUTES),
      ).toBeDefined();
    });
  });
});

describe('business-partner-portal seed permissions', () => {
  it('seeds the reprocess permission of the purchase invoice, next to forceDuplicate and releaseHold, with no role', () => {
    const names = permissions.map((permission) => permission.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate',
        'businessPartnerPortal.purchaseInvoiceHeader.releaseHold',
        'businessPartnerPortal.purchaseInvoiceHeader.reprocess',
      ]),
    );
    expect(
      permissions.find(
        (permission) => permission.name === 'businessPartnerPortal.purchaseInvoiceHeader.reprocess',
      )?.roleIds,
    ).toEqual([]);
  });

  it('seeds the acceptReview permission of the purchase invoice with no role', () => {
    const permission = permissions.find(
      (entry) => entry.name === 'businessPartnerPortal.purchaseInvoiceHeader.acceptReview',
    );

    expect(permission).toBeDefined();
    expect(permission?.roleIds).toEqual([]);
  });

  it('seeds the downloadSupplierDocument permission of the purchase invoice with no role', () => {
    const permission = permissions.find(
      (entry) =>
        entry.name === 'businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument',
    );

    expect(permission?.id).toBe('10ece714-ddae-5be7-8ae4-a1882067b9ce');
    expect(permission?.roleIds).toEqual([]);
  });

  it('seeds the reportErpStatus permission of the purchase invoice with no role', () => {
    const permission = permissions.find(
      (entry) => entry.name === 'businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus',
    );

    expect(permission?.id).toBe('d4395785-a362-5d07-8f34-bd96e92e1204');
    expect(permission?.roleIds).toEqual([]);
  });

  it('keeps every permission id unique', () => {
    expect(new Set(permissions.map((permission) => permission.id)).size).toBe(permissions.length);
  });
});
