import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { keyValues } from './business-partner-portal.seed.js';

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

  describe('step 2 keys', () => {
    it('seeds the confidence threshold as a NUMBER with no value, which turns the trigger off', () => {
      expect(entryOf('businessPartnerPortal.extractionStepTwo.confidenceThreshold')).toMatchObject({
        type: ToolsKeyValueTypeEnum.NUMBER,
        value: null,
        isActive: true,
        description: expect.stringContaining('confidence'),
      });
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
      expect(
        entryOf(
          BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD,
        ),
      ).toBeDefined();
    });
  });
});
