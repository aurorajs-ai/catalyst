import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/index.js';

import { BusinessPartnerPortalAzureInvoiceOcrService } from './business-partner-portal-azure-invoice-ocr.service.js';

// The SDK is mocked at its boundary only: client factory, `path().post()`, `isUnexpected`
// and the long-running poller. No network is reached.
const sdk = vi.hoisted(() => ({
  createClient: vi.fn(),
  path: vi.fn(),
  post: vi.fn(),
  isUnexpected: vi.fn(),
  getLongRunningPoller: vi.fn(),
  pollUntilDone: vi.fn(),
}));

vi.mock('@azure-rest/ai-document-intelligence', () => ({
  default: sdk.createClient,
  isUnexpected: sdk.isUnexpected,
  getLongRunningPoller: sdk.getLongRunningPoller,
}));

const ENDPOINT_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT';
const KEY_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_KEY';
const FICTITIOUS_ENDPOINT = 'https://fictitious-ocr.example.invalid/';
const FICTITIOUS_KEY = 'fictitious-key-0000';

const CONTENT = Buffer.from('fictitious document bytes');

// Reduced final poller body: real Azure shape, fictitious values.
const finalBody = (): Record<string, unknown> => ({
  status: 'succeeded',
  analyzeResult: {
    apiVersion: '2024-11-30',
    modelId: 'prebuilt-invoice',
    documents: [
      {
        docType: 'invoice',
        confidence: 1,
        fields: {
          InvoiceId: {
            type: 'string',
            valueString: 'FCT-0001',
            content: 'FCT-0001',
            confidence: 0.95,
          },
          InvoiceTotal: {
            type: 'currency',
            valueCurrency: { amount: 121, currencyCode: 'EUR' },
            content: '121,00',
            confidence: 0.81,
          },
          InvoiceDate: {
            type: 'date',
            valueDate: '2026-02-01',
            content: '01/02/2026',
            confidence: 0.93,
          },
          ReservationNumber: {
            type: 'string',
            valueString: 'R-4567',
            content: 'R-4567',
            confidence: 0.96,
          },
        },
      },
    ],
  },
});

const names = (count: number): string[] => Array.from({ length: count }, (_, i) => `Field${i}`);

describe('BusinessPartnerPortalAzureInvoiceOcrService', () => {
  const snapshot = { endpoint: process.env[ENDPOINT_ENV_KEY], key: process.env[KEY_ENV_KEY] };

  const restore = (name: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  };

  beforeEach(() => {
    process.env[ENDPOINT_ENV_KEY] = FICTITIOUS_ENDPOINT;
    process.env[KEY_ENV_KEY] = FICTITIOUS_KEY;

    for (const mock of Object.values(sdk)) {
      mock.mockReset();
    }
    sdk.createClient.mockReturnValue({ path: sdk.path });
    sdk.path.mockReturnValue({ post: sdk.post });
    sdk.post.mockResolvedValue({ status: '202' });
    sdk.isUnexpected.mockReturnValue(false);
    sdk.getLongRunningPoller.mockReturnValue({ pollUntilDone: sdk.pollUntilDone });
    sdk.pollUntilDone.mockResolvedValue({ status: '200', body: finalBody() });
  });

  afterEach(() => {
    restore(ENDPOINT_ENV_KEY, snapshot.endpoint);
    restore(KEY_ENV_KEY, snapshot.key);
  });

  describe('construction', () => {
    it('is a BusinessPartnerPortalInvoiceOcrService and builds the client once from the credentials', () => {
      const service = new BusinessPartnerPortalAzureInvoiceOcrService();

      expect(service).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrService);
      expect(sdk.createClient).toHaveBeenCalledTimes(1);
      expect(sdk.createClient).toHaveBeenCalledWith(
        FICTITIOUS_ENDPOINT,
        { key: FICTITIOUS_KEY },
        { apiVersion: '2024-11-30' },
      );
    });

    it('throws naming the key when it is missing (fail-closed)', () => {
      delete process.env[KEY_ENV_KEY];

      expect(() => new BusinessPartnerPortalAzureInvoiceOcrService()).toThrow(KEY_ENV_KEY);
      expect(sdk.createClient).not.toHaveBeenCalled();
    });
  });

  describe('request', () => {
    it('calls the prebuilt-invoice model with the base64 of the bytes', async () => {
      await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: [],
        legalEntityTin: null,
      });

      expect(sdk.path).toHaveBeenCalledWith(
        '/documentModels/{modelId}:analyze',
        'prebuilt-invoice',
      );
      expect(sdk.post).toHaveBeenCalledTimes(1);
      expect(sdk.post.mock.calls[0]![0]).toMatchObject({
        contentType: 'application/json',
        body: { base64Source: CONTENT.toString('base64') },
      });
    });

    it('does not request the paid feature when there are no extra fields', async () => {
      await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: [],
        legalEntityTin: null,
      });

      const options = sdk.post.mock.calls[0]![0];
      expect(options.queryParameters?.features).toBeUndefined();
      expect(options.queryParameters?.queryFields).toBeUndefined();
    });

    it('requests queryFields with the given names when there are extra fields', async () => {
      await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: ['ReservationNumber', 'OtherField'],
        legalEntityTin: null,
      });

      expect(sdk.post.mock.calls[0]![0].queryParameters).toEqual({
        features: ['queryFields'],
        queryFields: ['ReservationNumber', 'OtherField'],
      });
    });

    it('rejects 21 extra fields naming the limit and the count, without calling the provider', async () => {
      await expect(
        new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
          content: CONTENT,
          extraFieldNames: names(21),
          legalEntityTin: null,
        }),
      ).rejects.toThrow('at most 20 query fields per request; received 21');

      expect(sdk.post).not.toHaveBeenCalled();
    });

    it('throws the provider-agnostic invalid-request error for 21 extra fields', async () => {
      await expect(
        new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
          content: CONTENT,
          extraFieldNames: names(21),
          legalEntityTin: null,
        }),
      ).rejects.toBeInstanceOf(BusinessPartnerPortalInvoiceOcrInvalidRequestError);
    });

    it('accepts exactly 20 extra fields with a single call', async () => {
      await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: names(20),
        legalEntityTin: null,
      });

      expect(sdk.post).toHaveBeenCalledTimes(1);
      expect(sdk.post.mock.calls[0]![0].queryParameters.queryFields).toHaveLength(20);
    });
  });

  describe('result', () => {
    it('returns the final response unchanged as rawResponse', async () => {
      const result = await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: [],
        legalEntityTin: null,
      });

      expect(result.rawResponse).toEqual(finalBody());
    });

    it('derives classification, header and extra fields from that response', async () => {
      const result = await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: ['ReservationNumber'],
        legalEntityTin: null,
      });

      expect(result.classification).toEqual({ isInvoice: true, confidence: 0.81 });
      expect(result.header.invoiceNumber).toBe('FCT-0001');
      expect(result.header.total).toBe(121);
      expect(result.extraFields).toEqual([
        { name: 'ReservationNumber', value: 'R-4567', confidence: 0.96 },
      ]);
    });
  });

  describe('legal entity tin', () => {
    // Invoice 2026/000312: Azure read neither VendorTaxId nor CustomerTaxId; the text carries both.
    const bodyWithoutTaxIds = (): Record<string, unknown> => {
      const body = finalBody();
      (body.analyzeResult as Record<string, unknown>).content =
        'Español S.A.\nA84523505\nESA28047884\nC/ VILLAMARÍ Nº 110';

      return body;
    };

    it('is discarded from the text, so the supplier id is the one left', async () => {
      sdk.pollUntilDone.mockResolvedValue({ status: '200', body: bodyWithoutTaxIds() });

      const result = await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: [],
        legalEntityTin: 'A84523505',
      });

      expect(result.header.supplierTaxId).toBe('A28047884');
    });

    it('leaves the supplier id unresolved when the document has no legal entity tin', async () => {
      sdk.pollUntilDone.mockResolvedValue({ status: '200', body: bodyWithoutTaxIds() });

      const result = await new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
        content: CONTENT,
        extraFieldNames: [],
        legalEntityTin: null,
      });

      expect(result.header.supplierTaxId).toBeNull();
    });
  });

  describe('provider errors', () => {
    it('rejects with the service error code and message, never the key', async () => {
      sdk.post.mockResolvedValue({
        status: '400',
        body: { error: { code: 'InvalidRequest', message: 'The document is corrupted.' } },
      });
      sdk.isUnexpected.mockReturnValue(true);

      const failure = new BusinessPartnerPortalAzureInvoiceOcrService()
        .analyze({ content: CONTENT, extraFieldNames: [], legalEntityTin: null })
        .then(
          () => {
            throw new Error('Expected analyze to reject');
          },
          (error: Error) => error.message,
        );

      const message = await failure;
      expect(message).toContain('InvalidRequest');
      expect(message).toContain('The document is corrupted.');
      expect(message).not.toContain(FICTITIOUS_KEY);
      expect(sdk.getLongRunningPoller).not.toHaveBeenCalled();
    });

    it('rejects when the finished operation carries no analyzeResult', async () => {
      sdk.pollUntilDone.mockResolvedValue({ status: '200', body: { status: 'succeeded' } });

      await expect(
        new BusinessPartnerPortalAzureInvoiceOcrService().analyze({
          content: CONTENT,
          extraFieldNames: [],
          legalEntityTin: null,
        }),
      ).rejects.toThrow('analyzeResult');
    });
  });
});
