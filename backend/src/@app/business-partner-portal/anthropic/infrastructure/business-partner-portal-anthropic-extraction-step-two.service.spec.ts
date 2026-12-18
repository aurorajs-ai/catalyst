import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
} from '@app/business-partner-portal/shared/index.js';
import { UnrecoverableError } from 'bullmq';

import { BusinessPartnerPortalAnthropicExtractionStepTwoService } from './business-partner-portal-anthropic-extraction-step-two.service.js';

// The SDK is mocked at its boundary only: the client constructor and the calls the adapter makes.
// No network is reached.
const sdk = vi.hoisted(() => ({
  client: vi.fn(),
  stream: vi.fn(),
  finalMessage: vi.fn(),
  batchCreate: vi.fn(),
  batchRetrieve: vi.fn(),
  batchResults: vi.fn(),
}));

vi.mock('@anthropic-ai/sdk', () => ({ default: sdk.client }));

const API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';
const FICTITIOUS_API_KEY = 'sk-ant-fictitious-0000';
const MODEL = 'claude-fictitious-model';
const BATCH_ID = 'msgbatch_fictitious';
const MODEL_KEY = BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_MODEL;
const BATCH_MODE_KEY =
  BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE;

const ANSWER = {
  header: [{ code: 'agencyCode', value: 'MAD01' }],
  lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] }],
};
const PROMPT_VERSION = 'step-two-v8';
const MAPPED_ANSWER = {
  status: 'completed',
  reading: { model: MODEL, promptVersion: PROMPT_VERSION },
  answer: {
    header: [{ code: 'agencyCode', value: 'MAD01' }],
    lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] }],
  },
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

const entry = (result: Record<string, unknown>): Record<string, unknown> => ({
  custom_id: PROMPT_VERSION,
  result,
});

async function* resultsOf(...entries: Record<string, unknown>[]) {
  for (const item of entries) {
    yield item;
  }
}

const request = (): BusinessPartnerPortalExtractionStepTwoRequest => ({
  document: { content: Buffer.from('fictitious document bytes'), mediaType: 'application/pdf' },
  requestedFields: [
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'agencyCode',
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
      description: 'Flight',
      quantity: 1,
      unitPrice: 80,
      positionTotal: 80,
      discountAmount: 0,
      discountPercent: 0,
      taxRate: null,
    },
  ],
  doubtReview: null,
  legalEntityTin: null,
});

describe('BusinessPartnerPortalAnthropicExtractionStepTwoService', () => {
  const snapshot = process.env[API_KEY_ENV_KEY];
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
    setKeyValue: vi.fn(),
  };

  const monitoredFetch = vi.fn();
  const httpMonitor = { createFetch: vi.fn(() => monitoredFetch) };

  const service = () =>
    new BusinessPartnerPortalAnthropicExtractionStepTwoService(
      keyValueConfig,
      httpMonitor as never,
    );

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
    values = { [MODEL_KEY]: MODEL, [BATCH_MODE_KEY]: false };

    for (const mock of Object.values(sdk)) {
      mock.mockReset();
    }
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockImplementation(function () {
      return {
        messages: {
          stream: sdk.stream,
          batches: {
            create: sdk.batchCreate,
            retrieve: sdk.batchRetrieve,
            results: sdk.batchResults,
          },
        },
      };
    });
    sdk.stream.mockImplementation(() => ({ finalMessage: sdk.finalMessage }));
    sdk.finalMessage.mockResolvedValue(message());
    sdk.batchCreate.mockResolvedValue({ id: BATCH_ID, processing_status: 'in_progress' });
    sdk.batchRetrieve.mockResolvedValue({ id: BATCH_ID, processing_status: 'ended' });
    sdk.batchResults.mockResolvedValue(resultsOf(entry({ type: 'succeeded', message: message() })));
  });

  afterEach(() => {
    if (snapshot === undefined) {
      delete process.env[API_KEY_ENV_KEY];
    } else {
      process.env[API_KEY_ENV_KEY] = snapshot;
    }
  });

  describe('construction', () => {
    it('is the step 2 port and builds the client once from the key', () => {
      expect(service()).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoService);
      expect(sdk.client).toHaveBeenCalledTimes(1);
      expect(sdk.client).toHaveBeenCalledWith({
        apiKey: FICTITIOUS_API_KEY,
        fetch: monitoredFetch,
      });
      expect(httpMonitor.createFetch).toHaveBeenCalledWith({
        system: 'anthropic',
        level: 'METADATA',
      });
    });

    it('throws naming the variable, and no value, when the key is missing (fail-closed)', () => {
      delete process.env[API_KEY_ENV_KEY];

      expect(service).toThrow(API_KEY_ENV_KEY);
      expect(service).not.toThrow(/sk-ant/);
      expect(sdk.client).not.toHaveBeenCalled();
    });
  });

  describe('direct mode', () => {
    it('returns completed with the answer mapped to the port', async () => {
      await expect(service().submit(request())).resolves.toEqual(MAPPED_ANSWER);
      expect(sdk.stream).toHaveBeenCalledTimes(1);
      expect(sdk.batchCreate).not.toHaveBeenCalled();
    });

    it('sends the model of the key-value and the built request', async () => {
      await service().submit(request());

      const params = sdk.stream.mock.calls[0]![0];
      expect(params.model).toBe(MODEL);
      expect(params.output_config.format.type).toBe('json_schema');
    });

    it('keeps a field the model answered with null as a null value', async () => {
      sdk.finalMessage.mockResolvedValue(
        message({
          content: [
            {
              type: 'text',
              text: JSON.stringify({ header: [{ code: 'agencyCode', value: null }], lines: [] }),
            },
          ],
        }),
      );

      await expect(service().submit(request())).resolves.toEqual({
        status: 'completed',
        answer: { header: [{ code: 'agencyCode', value: null }], lines: [] },
        reading: { model: MODEL, promptVersion: PROMPT_VERSION },
      });
    });
  });

  describe('reading', () => {
    it('takes the model from what the provider answered, not from the key-value', async () => {
      sdk.finalMessage.mockResolvedValue(message({ model: 'claude-dated-snapshot' }));

      const result = await service().submit(request());

      expect(result).toMatchObject({
        reading: { model: 'claude-dated-snapshot', promptVersion: PROMPT_VERSION },
      });
    });

    it('streams the call: a long review does not fit a non-streaming request', async () => {
      await service().submit({
        ...request(),
        doubtReview: {
          reasons: [],
          stepOneReading: {},
          printedTaxSummary: [],
          catalogTaxPercentages: null,
        },
      });

      expect(sdk.stream.mock.calls[0]![0].max_tokens).toBe(32000);
      expect(sdk.stream.mock.calls[0]![0].output_config.effort).toBe('high');
    });
  });

  describe('batch mode', () => {
    beforeEach(() => {
      values[BATCH_MODE_KEY] = true;
    });

    it('creates one batch and returns pending with the batch id as the opaque ref', async () => {
      await expect(service().submit(request())).resolves.toEqual({
        status: 'pending',
        ref: BATCH_ID,
      });

      expect(sdk.stream).not.toHaveBeenCalled();
      expect(sdk.batchCreate).toHaveBeenCalledTimes(1);
      const [{ requests }] = sdk.batchCreate.mock.calls[0]!;
      expect(requests).toHaveLength(1);
      expect(requests[0].params.model).toBe(MODEL);
    });

    it('carries the prompt version in the custom id of the request', async () => {
      await service().submit(request());

      expect(sdk.batchCreate.mock.calls[0]![0].requests[0].custom_id).toBe(PROMPT_VERSION);
    });

    it('uses a custom id the Message Batches API accepts', async () => {
      await service().submit(request());

      expect(sdk.batchCreate.mock.calls[0]![0].requests[0].custom_id).toMatch(
        /^[a-zA-Z0-9_-]{1,64}$/,
      );
    });
  });

  describe('collect', () => {
    it('returns pending with the same ref while the batch is processing', async () => {
      sdk.batchRetrieve.mockResolvedValue({ id: BATCH_ID, processing_status: 'in_progress' });

      await expect(service().collect(BATCH_ID)).resolves.toEqual({
        status: 'pending',
        ref: BATCH_ID,
      });
      expect(sdk.batchResults).not.toHaveBeenCalled();
    });

    it('returns the mapped answer once the batch ended', async () => {
      await expect(service().collect(BATCH_ID)).resolves.toEqual(MAPPED_ANSWER);
      expect(sdk.batchRetrieve).toHaveBeenCalledWith(BATCH_ID);
      expect(sdk.batchResults).toHaveBeenCalledWith(BATCH_ID);
    });

    it('reads the prompt version of the collected reading from the custom id, not from the code', async () => {
      sdk.batchResults.mockResolvedValue(
        resultsOf({
          custom_id: 'step-two-v0',
          result: { type: 'succeeded', message: message({ model: 'claude-batch-model' }) },
        }),
      );

      await expect(service().collect(BATCH_ID)).resolves.toMatchObject({
        reading: { model: 'claude-batch-model', promptVersion: 'step-two-v0' },
      });
    });

    it.each(['errored', 'canceled', 'expired'])(
      'throws, naming the batch, when its result is %s',
      async (type) => {
        sdk.batchResults.mockResolvedValue(resultsOf(entry({ type })));

        const error = await rejection(service().collect(BATCH_ID));

        expect(error.message).toContain(BATCH_ID);
        expect(error.message).toContain(type);
      },
    );

    it('throws when the ended batch holds no result', async () => {
      sdk.batchResults.mockResolvedValue(resultsOf());

      const error = await rejection(service().collect(BATCH_ID));

      expect(error.message).toContain(BATCH_ID);
      expect(error.message).toContain('without a result');
    });

    it('keeps a failed batch retriable: a later attempt may still collect it', async () => {
      sdk.batchResults.mockResolvedValue(resultsOf(entry({ type: 'errored' })));

      expect(await rejection(service().collect(BATCH_ID))).not.toBeInstanceOf(UnrecoverableError);
    });
  });

  describe('answers a retry cannot fix', () => {
    it.each(['refusal', 'max_tokens'])(
      'raises the unrecoverable error when the stop reason is %s',
      async (stopReason) => {
        sdk.finalMessage.mockResolvedValue(message({ stop_reason: stopReason }));

        const error = await rejection(service().submit(request()));

        expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
        expect(error).toBeInstanceOf(UnrecoverableError);
        expect(error.message).toContain(stopReason);
      },
    );

    it('raises it too when a collected batch message was refused', async () => {
      sdk.batchResults.mockResolvedValue(
        resultsOf(entry({ type: 'succeeded', message: message({ stop_reason: 'refusal' }) })),
      );

      expect(await rejection(service().collect(BATCH_ID))).toBeInstanceOf(
        BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
      );
    });

    it('raises a plain, retriable error when the answer is not valid JSON', async () => {
      sdk.finalMessage.mockResolvedValue(
        message({ content: [{ type: 'text', text: 'not json' }] }),
      );

      const error = await rejection(service().submit(request()));

      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(error.message).toContain('not valid JSON');
    });

    it('raises a plain, retriable error when the answer carries no text block', async () => {
      sdk.finalMessage.mockResolvedValue(message({ content: [] }));

      const error = await rejection(service().submit(request()));

      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(error.message).toContain('no text block');
    });
  });

  describe('configuration', () => {
    it('reads the model on every submit, so a change applies without a restart', async () => {
      const adapter = service();
      await adapter.submit(request());
      values[MODEL_KEY] = 'claude-other-model';
      await adapter.submit(request());

      expect(sdk.stream.mock.calls[0]![0].model).toBe(MODEL);
      expect(sdk.stream.mock.calls[1]![0].model).toBe('claude-other-model');
    });

    it('reads the batch mode on every submit, so a change applies without a restart', async () => {
      const adapter = service();
      await adapter.submit(request());
      values[BATCH_MODE_KEY] = true;
      await adapter.submit(request());

      expect(sdk.stream).toHaveBeenCalledTimes(1);
      expect(sdk.batchCreate).toHaveBeenCalledTimes(1);
    });

    it.each([
      [MODEL_KEY, undefined],
      [MODEL_KEY, null],
      [MODEL_KEY, '   '],
      [MODEL_KEY, 5],
      [BATCH_MODE_KEY, undefined],
      [BATCH_MODE_KEY, 'true'],
    ])('is unrecoverable, naming %s, when its value is %j', async (key, value) => {
      values[key] = value;

      const error = await rejection(service().submit(request()));

      expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
      expect(error.message).toContain(key);
      expect(sdk.stream).not.toHaveBeenCalled();
      expect(sdk.batchCreate).not.toHaveBeenCalled();
    });

    it('lets a failure to read the key-value through as retriable: the database may come back', async () => {
      keyValueConfig.getKeyValue.mockRejectedValue(new Error('database down'));

      const error = await rejection(service().submit(request()));

      expect(error).not.toBeInstanceOf(UnrecoverableError);
      expect(error.message).toBe('database down');
    });
  });

  it('never puts the API key in an error message', async () => {
    sdk.finalMessage.mockResolvedValue(message({ stop_reason: 'refusal' }));

    const error = await rejection(service().submit(request()));

    expect(error.message).not.toContain(FICTITIOUS_API_KEY);
  });
});
