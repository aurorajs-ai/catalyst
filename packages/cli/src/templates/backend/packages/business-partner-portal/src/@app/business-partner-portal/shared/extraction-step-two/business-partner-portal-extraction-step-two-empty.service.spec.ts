import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalExtractionStepTwoEmptyService } from './business-partner-portal-extraction-step-two-empty.service.js';
import type { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import type { BusinessPartnerPortalExtractionStepTwoRequest } from './business-partner-portal-extraction-step-two.types.js';

const request = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoRequest> = {},
): BusinessPartnerPortalExtractionStepTwoRequest => ({
  document: { content: Buffer.from('%PDF-1.7'), mediaType: 'application/pdf' },
  requestedFields: [
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'agencyCode',
      dictionaryContext: 'Code of the travel agency',
      profileContext: 'Printed top right, next to the locator',
      admittedValues: ['MAD01', 'BCN02'],
      choices: null,
      valueType: 'TEXT',
    },
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'locator',
      dictionaryContext: null,
      profileContext: null,
      admittedValues: [],
      choices: null,
      valueType: 'TEXT',
    },
  ],
  positions: [
    {
      positionNumber: 1,
      description: 'Flight MAD-BCN',
      quantity: 1,
      unitPrice: 80,
      positionTotal: 80,
    },
  ],
  reconciliation: null,
  ...overrides,
});

describe('BusinessPartnerPortalExtractionStepTwoEmptyService', () => {
  // Typed as the port: the adapter ignores its arguments, the contract does not.
  const service: BusinessPartnerPortalExtractionStepTwoService =
    new BusinessPartnerPortalExtractionStepTwoEmptyService();

  it('answers completed with no header value and no line value, whatever it is asked', async () => {
    await expect(service.submit(request())).resolves.toEqual({
      status: 'completed',
      answer: { header: [], lines: [], reconciliation: null },
      reader: { model: 'none', promptVersion: 'none' },
    });
  });

  it('answers the same for a request with no field and no position', async () => {
    await expect(service.submit(request({ requestedFields: [], positions: [] }))).resolves.toEqual({
      status: 'completed',
      answer: { header: [], lines: [], reconciliation: null },
      reader: { model: 'none', promptVersion: 'none' },
    });
  });

  it('never defers: it has no batch to collect, so a collect also answers completed and empty', async () => {
    await expect(service.collect('any-ref')).resolves.toEqual({
      status: 'completed',
      answer: { header: [], lines: [], reconciliation: null },
      reader: { model: 'none', promptVersion: 'none' },
    });
  });
});
