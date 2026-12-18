import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION } from '../shared/index.js';
import { BusinessPartnerPortalAnthropicInvoiceOcrService } from './business-partner-portal-anthropic-invoice-ocr.service.js';

// The SDK is mocked at its boundary only: the client constructor and the streaming call.
const sdk = vi.hoisted(() => ({ client: vi.fn(), stream: vi.fn(), finalMessage: vi.fn() }));

vi.mock('@anthropic-ai/sdk', () => ({ default: sdk.client }));

const API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';
const MODEL_KEY = BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_ONE_MODEL;
const MODEL = 'claude-fictitious-model';
const RESPONDING_MODEL = 'claude-fictitious-model-2026-01-01';

const ANSWER = {
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'Acme SL',
    supplierAddress: null,
    customerTaxId: null,
    invoiceNumber: 'F-1',
    invoiceDate: '2026-01-31',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [],
  taxes: [],
  extraFields: [],
};

const message = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'msg_fictitious',
  type: 'message',
  role: 'assistant',
  model: RESPONDING_MODEL,
  content: [{ type: 'text', text: JSON.stringify(ANSWER) }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 20 },
  ...overrides,
});

const input = (): BusinessPartnerPortalInvoiceOcrInput => ({
  content: Buffer.from('fictitious document bytes'),
  mediaType: 'application/pdf',
  extraFieldNames: [],
  legalEntityTin: null,
});

describe('BusinessPartnerPortalAnthropicInvoiceOcrService', () => {
  const snapshot = process.env[API_KEY_ENV_KEY];
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
    setKeyValue: vi.fn(),
  };

  const monitoredFetch = vi.fn();
  const httpMonitor = { createFetch: vi.fn(() => monitoredFetch) };

  const service = () =>
    new BusinessPartnerPortalAnthropicInvoiceOcrService(keyValueConfig, httpMonitor as never);

  const rejection = async (promise: Promise<unknown>): Promise<Error> => {
    try {
      await promise;
    } catch (error) {
      return error as Error;
    }
    throw new Error('Expected the call to reject');
  };

  beforeEach(() => {
    process.env[API_KEY_ENV_KEY] = 'sk-ant-fictitious-0000';
    values = { [MODEL_KEY]: MODEL };

    for (const mock of Object.values(sdk)) {
      mock.mockReset();
    }
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockImplementation(function () {
      return { messages: { stream: sdk.stream } };
    });
    sdk.stream.mockImplementation(() => ({ finalMessage: sdk.finalMessage }));
    sdk.finalMessage.mockResolvedValue(message());
  });

  afterEach(() => {
    if (snapshot === undefined) {
      delete process.env[API_KEY_ENV_KEY];
    } else {
      process.env[API_KEY_ENV_KEY] = snapshot;
    }
  });

  describe('construction', () => {
    it('is the OCR port and builds the client once from the key', () => {
      expect(service()).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrService);
      expect(sdk.client).toHaveBeenCalledTimes(1);
      expect(sdk.client).toHaveBeenCalledWith({
        apiKey: 'sk-ant-fictitious-0000',
        fetch: monitoredFetch,
      });
      expect(httpMonitor.createFetch).toHaveBeenCalledWith({
        system: 'anthropic',
        level: 'METADATA',
      });
    });

    it('fails closed without ANTHROPIC_API_KEY', () => {
      delete process.env[API_KEY_ENV_KEY];

      expect(() => service()).toThrow('ANTHROPIC_API_KEY');
    });
  });

  describe('analyze', () => {
    it('streams one request with the model of the key-value and maps the answer', async () => {
      const result = await service().analyze(input());

      expect(sdk.stream).toHaveBeenCalledTimes(1);
      expect(sdk.stream.mock.calls[0]?.[0]).toMatchObject({ model: MODEL });
      expect(result.classification).toEqual({
        isInvoice: true,
        needsReview: false,
        reviewReason: null,
      });
      expect(result.header.invoiceNumber).toBe('F-1');
      expect(result.rawResponse).toEqual(ANSWER);
    });

    it('records the model that answered and the prompt version as the reading', async () => {
      const result = await service().analyze(input());

      expect(result.reading).toEqual({
        model: RESPONDING_MODEL,
        promptVersion: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION,
      });
    });

    it('reads the model key on every call so a change applies to the next document', async () => {
      const ocr = service();
      await ocr.analyze(input());
      values[MODEL_KEY] = 'claude-another-model';
      await ocr.analyze(input());

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledTimes(2);
      expect(sdk.stream.mock.calls[1]?.[0]).toMatchObject({ model: 'claude-another-model' });
    });

    it.each([
      ['no value', undefined],
      ['a null', null],
      ['a blank text', '   '],
      ['a number', 5],
    ])('fails as an invalid request when the model key has %s', async (_label, value) => {
      values[MODEL_KEY] = value;

      const error = await rejection(service().analyze(input()));

      expect(error).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrInvalidRequestError);
      expect(error.message).toContain(MODEL_KEY);
      expect(sdk.stream).not.toHaveBeenCalled();
    });

    it('lets a failure to read the key propagate untouched', async () => {
      const failure = new Error('database down');
      keyValueConfig.getKeyValue.mockRejectedValue(failure);

      await expect(service().analyze(input())).rejects.toBe(failure);
    });

    it.each(['refusal', 'max_tokens'])(
      'a %s has no remedy: it is an invalid request, so the job is not retried',
      async (stopReason) => {
        sdk.finalMessage.mockResolvedValue(message({ stop_reason: stopReason }));

        const error = await rejection(service().analyze(input()));

        expect(error).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrInvalidRequestError);
        expect(error.message).toContain(stopReason);
      },
    );

    it('fails when the answer carries no text block', async () => {
      sdk.finalMessage.mockResolvedValue(message({ content: [] }));

      await expect(service().analyze(input())).rejects.toThrow('no text block');
    });

    it('fails when the text is not the expected shape', async () => {
      sdk.finalMessage.mockResolvedValue(
        message({ content: [{ type: 'text', text: '{"classification": 1}' }] }),
      );

      await expect(service().analyze(input())).rejects.toThrow('expected shape');
    });
  });
});
