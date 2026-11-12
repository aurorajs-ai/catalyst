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
const READER = { model: MODEL, promptVersion: 'step-two-2' };
const MAPPED_ANSWER = {
  status: 'completed',
  answer: {
    header: [{ code: 'agencyCode', value: 'MAD01' }],
    lines: [{ positionNumber: 1, fields: [{ code: 'locator', value: 'XK29QZ' }] }],
    reconciliation: null,
  },
  reader: READER,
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
  custom_id: 'step-two',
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
    { positionNumber: 1, description: 'Flight', quantity: 1, unitPrice: 80, positionTotal: 80 },
  ],
  reconciliation: null,
});

describe('BusinessPartnerPortalAnthropicExtractionStepTwoService', () => {
  const snapshot = process.env[API_KEY_ENV_KEY];
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
    setKeyValue: vi.fn(),
  };

  const service = () => new BusinessPartnerPortalAnthropicExtractionStepTwoService(keyValueConfig);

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
    sdk.stream.mockReturnValue({ finalMessage: sdk.finalMessage });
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
      expect(sdk.client).toHaveBeenCalledWith({ apiKey: FICTITIOUS_API_KEY });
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
      expect(sdk.finalMessage).toHaveBeenCalledTimes(1);
      expect(sdk.batchCreate).not.toHaveBeenCalled();
    });

    it('sends the model of the key-value and the built request', async () => {
      await service().submit(request());

      const params = sdk.stream.mock.calls[0]![0];
      expect(params.model).toBe(MODEL);
      expect(params.output_config.format.type).toBe('json_schema');
    });

    it('streams the call and reads the final message, with 32 000 tokens and a high effort', async () => {
      await service().submit(request());

      const params = sdk.stream.mock.calls[0]![0];
      expect(params.max_tokens).toBe(32000);
      expect(params.output_config.effort).toBe('high');
      expect(sdk.finalMessage).toHaveBeenCalledTimes(1);
    });

    it('checks the stop reason before it reads the content: a cut answer that would parse is still a failure', async () => {
      sdk.finalMessage.mockResolvedValue(message({ stop_reason: 'max_tokens' }));

      const error = await rejection(service().submit(request()));

      expect(error).toBeInstanceOf(BusinessPartnerPortalExtractionStepTwoUnrecoverableError);
    });

    it('returns the model that answered and the prompt version as the reader', async () => {
      sdk.finalMessage.mockResolvedValue(message({ model: 'claude-sonnet-5-5-20261001' }));

      const result = await service().submit(request());

      expect(result).toMatchObject({
        reader: { model: 'claude-sonnet-5-5-20261001', promptVersion: 'step-two-2' },
      });
    });

    it('maps the reconciliation of the answer when it is requested', async () => {
      const reconciliation = {
        actions: [
          {
            field: 'totalAmount',
            kind: 'correct',
            from: 1535.54,
            to: 235.54,
            operation: { operands: [1535.54, 1300], operator: 'subtract', result: 235.54 },
            evidence: ['Advance D24/26 1300.00'],
            explanation: 'Advance already invoiced',
          },
        ],
        reconciled: true,
        humanReviewReason: null,
        values: { totalAmount: 235.54 },
      };
      sdk.finalMessage.mockResolvedValue(
        message({
          content: [{ type: 'text', text: JSON.stringify({ ...ANSWER, reconciliation }) }],
        }),
      );

      const result = await service().submit({
        ...request(),
        reconciliation: {
          stepOneReading: { header: {}, positions: [], taxBreakdowns: [] },
          doubtReasons: [],
          fieldContexts: [],
        },
      });

      expect(result).toMatchObject({ status: 'completed', answer: { reconciliation } });
      expect(sdk.stream.mock.calls[0]![0].output_config.format.schema.required).toContain(
        'reconciliation',
      );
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
        answer: { header: [{ code: 'agencyCode', value: null }], lines: [], reconciliation: null },
        reader: READER,
      });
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
    it('sends the same parameters as the direct call: a batch cannot stream, but nothing else differs', async () => {
      await service().submit(request());
      await service().submit({ ...request() });
      const direct = sdk.batchCreate.mock.calls[0]![0].requests[0].params;

      expect(direct.max_tokens).toBe(32000);
      expect(direct.output_config.effort).toBe('high');
      expect(direct.output_config.format.type).toBe('json_schema');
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
      expect(sdk.finalMessage).toHaveBeenCalledTimes(1);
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
