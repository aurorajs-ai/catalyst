import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalInvoiceOcrService,
  BusinessPartnerPortalInvoiceOcrUnrecoverableError,
  type BusinessPartnerPortalInvoiceOcrInput,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION } from '../shared/index.js';
import { BusinessPartnerPortalAnthropicInvoiceOcrService } from './business-partner-portal-anthropic-invoice-ocr.service.js';

// The SDK is mocked at its boundary only: the client constructor and the streamed call. No network
// is reached.
const sdk = vi.hoisted(() => ({
  client: vi.fn(),
  stream: vi.fn(),
  finalMessage: vi.fn(),
}));

vi.mock('@anthropic-ai/sdk', () => ({ default: sdk.client }));

const API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';
const FICTITIOUS_API_KEY = 'sk-ant-fictitious-0000';
const MODEL = 'claude-fictitious-model';
const MODEL_KEY = BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL;

const ANSWER = {
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
  header: {
    supplierTaxId: 'ESB12345678',
    supplierName: 'Supplier SL',
    supplierAddress: null,
    customerTaxId: null,
    invoiceNumber: 'F-1',
    invoiceDate: '2026-10-01',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [{ description: 'Flight', quantity: 1, unitPrice: 100, amount: 100, taxRate: 21 }],
  taxBreakdown: [{ rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [{ name: 'agencyCode', value: 'MAD01' }],
};

const message = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'msg_fictitious',
  type: 'message',
  role: 'assistant',
  model: MODEL,
  content: [{ type: 'text', text: JSON.stringify(ANSWER) }],
  stop_reason: 'end_turn',
  stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 20 },
  ...overrides,
});

const input = (
  overrides: Partial<BusinessPartnerPortalInvoiceOcrInput> = {},
): BusinessPartnerPortalInvoiceOcrInput => ({
  content: Buffer.from('fictitious document bytes'),
  mediaType: 'application/pdf',
  extraFieldNames: ['agencyCode'],
  ...overrides,
});

describe('BusinessPartnerPortalAnthropicInvoiceOcrService', () => {
  const snapshot = process.env[API_KEY_ENV_KEY];
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
    setKeyValue: vi.fn(),
  };

  const service = () => new BusinessPartnerPortalAnthropicInvoiceOcrService(keyValueConfig);

  const rejection = async (promise: Promise<unknown>): Promise<Error> => {
    try {
      await promise;
    } catch (error) {
      return error as Error;
    }
    throw new Error('Expected the call to reject');
  };

  beforeEach(() => {
    process.env[API_KEY_ENV_KEY] = FICTITIOUS_API_KEY;
    values = { [MODEL_KEY]: MODEL };

    for (const mock of Object.values(sdk)) {
      mock.mockReset();
    }
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockImplementation(function () {
      return { messages: { stream: sdk.stream } };
    });
    sdk.stream.mockReturnValue({ finalMessage: sdk.finalMessage });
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
      expect(sdk.client).toHaveBeenCalledWith({ apiKey: FICTITIOUS_API_KEY });
    });

    it('throws naming the variable, and no value, when the key is missing (fail-closed)', () => {
      delete process.env[API_KEY_ENV_KEY];

      expect(service).toThrow(API_KEY_ENV_KEY);
      expect(service).not.toThrow(/sk-ant/);
      expect(sdk.client).not.toHaveBeenCalled();
    });

    it('throws naming the variable when the key is blank', () => {
      process.env[API_KEY_ENV_KEY] = '   ';

      expect(service).toThrow(API_KEY_ENV_KEY);
    });
  });

  describe('analyze', () => {
    it('makes one streamed call to the configured model and reads the final message', async () => {
      await service().analyze(input());

      expect(sdk.stream).toHaveBeenCalledTimes(1);
      const params = sdk.stream.mock.calls[0]![0];
      expect(params.model).toBe(MODEL);
      expect(params.max_tokens).toBe(32000);
      expect(params.output_config.effort).toBe('high');
      expect(params.output_config.format.type).toBe('json_schema');
      expect(params.messages[0].content[0].type).toBe('document');
      expect(sdk.finalMessage).toHaveBeenCalledTimes(1);
    });

    it('reads the model key on every call', async () => {
      const ocr = service();

      await ocr.analyze(input());
      values[MODEL_KEY] = 'claude-another-model';
      await ocr.analyze(input());

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(MODEL_KEY);
      expect(sdk.stream.mock.calls[0]![0].model).toBe(MODEL);
      expect(sdk.stream.mock.calls[1]![0].model).toBe('claude-another-model');
    });

    it('returns the mapped result with the reader holding the model and the prompt version', async () => {
      const result = await service().analyze(input());

      expect(result.reader).toEqual({
        model: MODEL,
        promptVersion: BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION,
      });
      expect(result.reading).toEqual(ANSWER);
      expect(result.header.invoiceNumber).toBe('F-1');
      expect(result.extraFields).toEqual([{ name: 'agencyCode', value: 'MAD01' }]);
      expect(result.classification.isInvoice).toBe(true);
    });

    it.each([undefined, null])('fails without a call when the model key is %s', async (value) => {
      values[MODEL_KEY] = value;

      const error = await rejection(service().analyze(input()));

      expect(error).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrUnrecoverableError);
      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'CONFIG_MISSING',
      );
      expect(error.message).toContain(MODEL_KEY);
      expect(sdk.stream).not.toHaveBeenCalled();
    });

    it.each([['blank text', '  '], ['a number', 42]])(
      'fails without a call when the model key is %s',
      async (_label, value) => {
        values[MODEL_KEY] = value;

        const error = await rejection(service().analyze(input()));

        expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
          'CONFIG_INVALID',
        );
        expect(sdk.stream).not.toHaveBeenCalled();
      },
    );

    it('checks the stop reason before the content: a refusal is MODEL_REFUSED', async () => {
      sdk.finalMessage.mockResolvedValue(message({ stop_reason: 'refusal', content: [] }));

      const error = await rejection(service().analyze(input()));

      expect(error).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrUnrecoverableError);
      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'MODEL_REFUSED',
      );
      expect(error.message).toContain('refusal');
    });

    it('an answer cut by the output limit is ANSWER_TRUNCATED even if its text parses', async () => {
      sdk.finalMessage.mockResolvedValue(message({ stop_reason: 'max_tokens' }));

      const error = await rejection(service().analyze(input()));

      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'ANSWER_TRUNCATED',
      );
      expect(error.message).toContain('max_tokens');
    });

    it('an answer with no text block is ANSWER_INVALID', async () => {
      sdk.finalMessage.mockResolvedValue(message({ content: [] }));

      const error = await rejection(service().analyze(input()));

      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'ANSWER_INVALID',
      );
    });

    it('an unsupported media type is UNSUPPORTED_MEDIA_TYPE and makes no call', async () => {
      const error = await rejection(service().analyze(input({ mediaType: 'text/plain' })));

      expect((error as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
        'UNSUPPORTED_MEDIA_TYPE',
      );
      expect(sdk.stream).not.toHaveBeenCalled();
    });

    it.each([429, 500, 529])(
      'rethrows an API error %s untouched, so the job retries it',
      async (status) => {
        const apiError = Object.assign(new Error(`API ${status}`), { status });
        sdk.finalMessage.mockRejectedValue(apiError);

        const error = await rejection(service().analyze(input()));

        expect(error).toBe(apiError);
        expect(error).not.toBeInstanceOf(BusinessPartnerPortalInvoiceOcrUnrecoverableError);
      },
    );

    it('rethrows a failure to read the key-value untouched', async () => {
      const failure = new Error('database unavailable');
      keyValueConfig.getKeyValue.mockRejectedValue(failure);

      expect(await rejection(service().analyze(input()))).toBe(failure);
    });
  });
});
